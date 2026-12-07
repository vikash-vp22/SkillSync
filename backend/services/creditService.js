// Is service ko creditController.js aur exchangeService.js use karte hain.
// Ye user balance aur uski credit history ko transaction ke andar manage karta hai.
import User from "../models/User.js";
import CreditTransaction from "../models/CreditTransaction.js";
import { businessError, hasValidIds } from "../utils/exchangeUtils.js";

// Acceptance ke waqt learner ke balance se credit reserve karta hai.
// exchangeService.js ise MongoDB transaction session ke saath call karta hai.
export const reserveCredit = async (userId, exchangeId, amount, session) => {
    const updatedUser = await User.findOneAndUpdate(
        { _id: userId, credits: { $gte: amount } },
        { $inc: { credits: -amount } },
        { new: true, session, runValidators: true }
    );

    if (!updatedUser) return false;

    await CreditTransaction.create(
        [{ userId, exchangeId, amount, type: "reserved", direction: "debit" }],
        { session }
    );
    return true;
};

// Dono confirmations ke baad reserved credit teacher ko transfer karta hai.
// exchangeService.js ise completion transaction ke andar call karta hai.
export const transferCredit = async (userId, exchangeId, amount, session) => {
    const updatedUser = await User.findByIdAndUpdate(
        userId,
        { $inc: { credits: amount } },
        { new: true, session, runValidators: true }
    );
    if (!updatedUser) throw new Error("Credit recipient no longer exists.");

    await CreditTransaction.create(
        [{ userId, exchangeId, amount, type: "transferred", direction: "credit" }],
        { session }
    );
};

// Accepted exchange cancel hone par learner ko pehle reserved credit wapas karta hai.
// exchangeService.js ise cancellation transaction me call karta hai.
export const refundCredit = async (userId, exchangeId, amount, session) => {
    const updatedUser = await User.findByIdAndUpdate(
        userId,
        { $inc: { credits: amount } },
        { new: true, session, runValidators: true }
    );
    if (!updatedUser) throw new Error("Credit owner no longer exists.");

    await CreditTransaction.create(
        [{ userId, exchangeId, amount, type: "refunded", direction: "credit" }],
        { session }
    );
};

// GET /api/credits/balance ke liye logged-in user ka balance deta hai.
export const getCreditBalance = async (userId) => {
    if (!hasValidIds(userId)) return businessError(400, "Invalid user ID.");

    const user = await User.findById(userId).select("credits");
    if (!user) return businessError(404, "User not found.");
    return { data: { credits: user.credits } };
};

// GET /api/credits/history ke liye sirf logged-in user ke ledger entries deta hai.
export const getCreditHistory = async (userId) => {
    if (!hasValidIds(userId)) return businessError(400, "Invalid user ID.");
    if (!(await User.exists({ _id: userId }))) return businessError(404, "User not found.");

    const transactions = await CreditTransaction.find({ userId })
        .select("exchangeId type amount direction createdAt")
        .sort({ createdAt: -1 });
    return { data: transactions };
};
