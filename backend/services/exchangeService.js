// Is service ko exchangeController.js import karta hai; ye exchange request ka business flow models aur utils se chalata hai.
// Mongoose ObjectId conversion aur case-insensitive comparison ke liye use hota hai.
import mongoose from "mongoose";
// Exchange model se requests create, read aur status update hoti hain.
import Exchange from "../models/Exchange.js";
// User model se learner/teacher ki existence, credits aur offered skills check hoti hain.
import User from "../models/User.js";
import { reserveCredit, refundCredit, transferCredit } from "./creditService.js";
// Skill utility receiver ki offered list me exact case-insensitive skill match banati hai.
import { makeSkillNamePattern } from "../utils/skillUtils.js";
// Shared helpers service ke errors aur MongoDB ID validation ko consistent rakhte hain.
import { businessError, hasValidIds } from "../utils/exchangeUtils.js";

// Ye internal helper rejectExchangeRequest aur cancelPendingRequest dono se call hota hai.
// exchangeId request ka ID, actorId logged-in user ka ID, actorField owner field, aur nextStatus naya status hai.
// Ye updated request ya controller ke liye business error object return karta hai.
const updatePendingRequest = async (exchangeId, actorId, actorField, nextStatus) => {
    // Dono IDs required hain; invalid ID par database query ke bina 400 result bhejte hain.
    if (!hasValidIds(actorId, exchangeId)) {
        return businessError(400, "Invalid user or exchange ID.");
    }

    // Ek hi atomic query ID, owner aur pending status check karke status badalti hai.
    // [actorField] dynamic field hai: reject me receiver, cancel me sender; $set sirf status update karta hai.
    // new:true updated document deta hai aur runValidators schema ke status rules chalata hai.
    const updatedExchange = await Exchange.findOneAndUpdate(
        { _id: exchangeId, [actorField]: actorId, status: "pending" },
        { $set: { status: nextStatus } },
        { new: true, runValidators: true }
    );

    if (updatedExchange) return { data: updatedExchange };

    // Update match na ho toh read se wajah pata karte hain: request missing (404), doosra user (403), ya non-pending status (409).
    const exchange = await Exchange.findById(exchangeId).select("sender receiver status");
    if (!exchange) return businessError(404, "Exchange request not found.");
    if (!exchange[actorField].equals(new mongoose.Types.ObjectId(actorId))) {
        return businessError(403, "You are not allowed to change this request.");
    }
    return businessError(409, "Only pending requests can be changed.");
};

// Transaction ke andar business error throw karte hain, taaki pehle hue writes bhi rollback ho jayen.
const stopTransaction = (status, message) => {
    const error = new Error(message);
    error.businessStatus = status;
    throw error;
};

// exchangeController.js ka createExchange handler ise call karta hai.
// senderId authMiddleware se aane wala learner ID hai; requestValues exchangeValidator.js ke validated values hain.
// Success par { data: exchange }, business failure par { error } controller ko return hota hai.
export const createExchangeRequest = async (senderId, requestValues) => {
    const { receiver: receiverId, requestedSkill, message = "" } = requestValues;

    // Sender aur receiver dono valid IDs hone chahiye; invalid input par 400 business error milta hai.
    if (!hasValidIds(senderId, receiverId)) {
        return businessError(400, "Invalid sender or receiver ID.");
    }

    // Dono strings uppercase/lowercase me ho sakti hain; ObjectId.equals canonical ID compare karke self-request rokta hai.
    const senderObjectId = new mongoose.Types.ObjectId(senderId);
    const receiverObjectId = new mongoose.Types.ObjectId(receiverId);
    if (senderObjectId.equals(receiverObjectId)) {
        return businessError(400, "You cannot send an exchange request to yourself.");
    }

    // Step 1: User.find() me $in dono IDs me se kisi ek ko dhoondhta hai; select() sirf credits aur teacher ki offered skills lata hai.
    // MongoDB result users array ke roop me service ko deta hai; password aur email query me select nahi hote.
    const users = await User.find({ _id: { $in: [senderId, receiverId] } })
        .select("credits skillsOffered");
    const sender = users.find((user) => user._id.equals(senderObjectId));
    const receiver = users.find((user) => user._id.equals(receiverObjectId));

    // Dono documents na mile toh request create nahi ho sakti.
    if (!sender || !receiver) return businessError(404, "Sender or receiver user not found.");

    // Step 2: makeSkillNamePattern anchored exact regex banata hai; some() offered skills me case-insensitive exact match dhoondhta hai.
    // Jaise "React" aur "react" match hain, lekin "React Native" match nahi hai.
    const requestedSkillPattern = makeSkillNamePattern(requestedSkill);
    const receiverOffersSkill = receiver.skillsOffered.some((skill) =>
        requestedSkillPattern.test(skill.name)
    );
    if (!receiverOffersSkill) {
        return businessError(400, "Receiver does not offer the requested skill.");
    }

    // Step 3: Har request ek credit ki hoti hai; abhi sirf balance check hota hai, deduction acceptance par hoga.
    if (sender.credits < 1) {
        return businessError(409, "Not enough credits for this exchange request.");
    }

    // Step 4: wahi learner, teacher aur skill ka pending/accepted request duplicate hota hai.
    // $in dono active statuses check karta hai; collation strength 2 skill ke case ko ignore karti hai.
    const existingRequest = await Exchange.findOne({
        sender: senderId,
        receiver: receiverId,
        requestedSkill,
        status: { $in: ["pending", "accepted"] },
    }).collation({ locale: "en", strength: 2 });

    // Existing request milne par 409 deta hai; warna creation ki taraf badhte hain.
    if (existingRequest) return businessError(409, "A pending or accepted request already exists for this skill.");

    try {
        // Step 5: Exchange.create() ek pending request save karta hai jiska fixed cost ek credit hai.
        // Request banate waqt learner ke User.credits balance me koi deduction nahi hoti.
        const exchange = await Exchange.create({
            sender: senderId,
            receiver: receiverId,
            requestedSkill,
            credits: 1,
            status: "pending",
            message,
        });

        // Saved Exchange document ko controller tak data ke roop me bhejte hain.
        return { data: exchange };
    } catch (error) {
        // Unique partial index ke saath concurrent duplicate insert me MongoDB E11000 deta hai; ise business 409 me badalte hain.
        if (error.code === 11000) {
            return businessError(409, "A pending or accepted request already exists for this skill.");
        }
        throw error;
    }
};

// exchangeController.js ka getSentExchanges handler ise senderId (req.user) ke saath call karta hai.
// Ye newest-first requests aur public receiver details return karta hai; query result { data } me controller ko milta hai.
export const getSentRequests = async (senderId) => {
    if (!hasValidIds(senderId)) return businessError(400, "Invalid user ID.");

    // find() sender ki requests lata hai; populate() sirf receiver ka public profile dikhata hai, sort() latest pehle rakhta hai.
    const requests = await Exchange.find({ sender: senderId })
        .select("sender receiver requestedSkill credits status message senderConfirmed receiverConfirmed createdAt updatedAt")
        .populate("receiver", "name bio location profilePicture")
        .sort({ createdAt: -1 });

    return { data: requests };
};

// exchangeController.js ka getReceivedExchanges handler ise receiverId (req.user) ke saath call karta hai.
// Ye newest-first requests aur public sender details { data } me controller ko return karta hai.
export const getReceivedRequests = async (receiverId) => {
    if (!hasValidIds(receiverId)) return businessError(400, "Invalid user ID.");

    // find() receiver ki requests lata hai; populate() sender ka limited public data jodta hai, sort() latest pehle rakhta hai.
    const requests = await Exchange.find({ receiver: receiverId })
        .select("sender receiver requestedSkill credits status message senderConfirmed receiverConfirmed createdAt updatedAt")
        .populate("sender", "name bio location profilePicture")
        .sort({ createdAt: -1 });

    return { data: requests };
};

// exchangeController.js ka rejectExchange handler receiverId aur exchangeId deta hai; helper pending request ko atomically reject karta hai.
// Iska result helper se seedha controller ko return hota hai.
export const rejectExchangeRequest = async (receiverId, exchangeId) =>
    updatePendingRequest(exchangeId, receiverId, "receiver", "rejected");

// exchangeController.js ka cancelExchange handler senderId aur exchangeId deta hai; wahi helper pending request cancel karta hai.
// Iska result helper se seedha controller ko return hota hai.
export const cancelPendingRequest = async (senderId, exchangeId) => {
    if (!hasValidIds(senderId, exchangeId)) return businessError(400, "Invalid user or exchange ID.");

    const session = await mongoose.startSession();
    try {
        let result;
        await session.withTransaction(async () => {
            const exchange = await Exchange.findById(exchangeId).session(session);
            if (!exchange) stopTransaction(404, "Exchange request not found.");
            if (!exchange.sender.equals(new mongoose.Types.ObjectId(senderId))) {
                stopTransaction(403, "Only the sender can cancel this request.");
            }
            if (exchange.status !== "pending" && exchange.status !== "accepted") {
                stopTransaction(409, "Only pending or accepted exchanges can be cancelled.");
            }

            // Accepted request ka reserved credit learner ko refund hota hai; pending request me kuch reserve nahi hua.
            if (exchange.status === "accepted" && exchange.reservedCredits > 0) {
                if (exchange.credits !== 1 || exchange.reservedCredits !== 1) {
                    stopTransaction(409, "The reserved credit amount is inconsistent.");
                }
                await refundCredit(exchange.sender, exchange._id, exchange.reservedCredits, session);
            }

            const updatedExchange = await Exchange.findOneAndUpdate(
                { _id: exchange._id, sender: senderId, status: exchange.status },
                { $set: { status: "cancelled", reservedCredits: 0 } },
                { new: true, runValidators: true, session }
            );
            if (!updatedExchange) stopTransaction(409, "This exchange was changed by another request.");
            result = { data: updatedExchange };
        });
        return result;
    } catch (error) {
        if (error.businessStatus) return businessError(error.businessStatus, error.message);
        if (error.code === 11000) return businessError(409, "This exchange credit action was already recorded.");
        throw error;
    } finally {
        await session.endSession();
    }
};

// Receiver ke acceptance par ek credit reserve karke request accepted karta hai.
// exchangeController.js ka acceptExchange handler ise req.user aur req.params.id ke saath call karta hai.
export const acceptExchangeRequest = async (receiverId, exchangeId) => {
    if (!hasValidIds(receiverId, exchangeId)) return businessError(400, "Invalid user or exchange ID.");

    const session = await mongoose.startSession();
    try {
        let result;
        await session.withTransaction(async () => {
            const exchange = await Exchange.findById(exchangeId).session(session);
            if (!exchange) stopTransaction(404, "Exchange request not found.");
            if (!exchange.receiver.equals(new mongoose.Types.ObjectId(receiverId))) {
                stopTransaction(403, "Only the receiver can accept this request.");
            }
            if (exchange.status !== "pending") stopTransaction(409, "Only pending requests can be accepted.");

            // Purane zero-credit records ko nayi one-credit policy ke tahat accept nahi karte.
            if (exchange.credits !== 1) stopTransaction(409, "Only one-credit exchange requests can be accepted.");

            // Credit pehle transaction me reserve hota hai; baad me status update fail ho toh dono writes rollback honge.
            const reserved = await reserveCredit(exchange.sender, exchange._id, exchange.credits, session);
            if (!reserved) stopTransaction(409, "The learner does not have enough credits.");

            const updatedExchange = await Exchange.findOneAndUpdate(
                { _id: exchange._id, receiver: receiverId, status: "pending" },
                {
                    $set: {
                        status: "accepted",
                        reservedCredits: 1,
                        senderConfirmed: false,
                        receiverConfirmed: false,
                    },
                },
                { new: true, runValidators: true, session }
            );
            if (!updatedExchange) stopTransaction(409, "This request was changed by another operation.");
            result = { data: updatedExchange };
        });
        return result;
    } catch (error) {
        if (error.businessStatus) return businessError(error.businessStatus, error.message);
        if (error.code === 11000) return businessError(409, "This exchange credit action was already recorded.");
        throw error;
    } finally {
        await session.endSession();
    }
};

// Sender aur receiver apni alag confirmation bhejte hain; dono confirm karne par hi exchange complete hota hai.
// exchangeController.js ka completeExchange handler is function ko authenticated user ID deta hai.
export const confirmExchangeCompletion = async (userId, exchangeId) => {
    if (!hasValidIds(userId, exchangeId)) return businessError(400, "Invalid user or exchange ID.");

    const session = await mongoose.startSession();
    try {
        let result;
        await session.withTransaction(async () => {
            const exchange = await Exchange.findById(exchangeId).session(session);
            if (!exchange) stopTransaction(404, "Exchange request not found.");

            const actorId = new mongoose.Types.ObjectId(userId);
            const isSender = exchange.sender.equals(actorId);
            const isReceiver = exchange.receiver.equals(actorId);
            if (!isSender && !isReceiver) stopTransaction(403, "Only exchange participants can confirm completion.");

            // Completed request par participant ki repeat confirmation safe no-op hai.
            if (exchange.status === "completed") {
                result = { data: exchange };
                return;
            }
            if (exchange.status !== "accepted") stopTransaction(409, "Only accepted exchanges can be confirmed.");

            // Sirf authenticated participant ka confirmation field update hota hai.
            const confirmationField = isSender ? "senderConfirmed" : "receiverConfirmed";
            const confirmedExchange = await Exchange.findOneAndUpdate(
                { _id: exchange._id, status: "accepted" },
                { $set: { [confirmationField]: true } },
                { new: true, runValidators: true, session }
            );
            if (!confirmedExchange) stopTransaction(409, "This exchange was changed by another request.");

            // Ek confirmation par status accepted rehta hai; dono confirmations final completion chalaate hain.
            if (!confirmedExchange.senderConfirmed || !confirmedExchange.receiverConfirmed) {
                result = { data: confirmedExchange };
                return;
            }

            // Sirf acceptance par reserved hua ek credit teacher ko transfer hota hai.
            if (confirmedExchange.credits !== 1 || confirmedExchange.reservedCredits !== 1) {
                stopTransaction(409, "This exchange has no valid one-credit reservation.");
            }
            await transferCredit(
                confirmedExchange.receiver,
                confirmedExchange._id,
                confirmedExchange.reservedCredits,
                session
            );

            const completedExchange = await Exchange.findOneAndUpdate(
                {
                    _id: confirmedExchange._id,
                    status: "accepted",
                    senderConfirmed: true,
                    receiverConfirmed: true,
                },
                { $set: { status: "completed", reservedCredits: 0 } },
                { new: true, runValidators: true, session }
            );
            if (!completedExchange) stopTransaction(409, "This exchange was changed by another request.");
            result = { data: completedExchange };
        });
        return result;
    } catch (error) {
        if (error.businessStatus) return businessError(error.businessStatus, error.message);
        if (error.code === 11000) return businessError(409, "This exchange credit action was already recorded.");
        throw error;
    } finally {
        await session.endSession();
    }
};
