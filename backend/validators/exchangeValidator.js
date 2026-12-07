// exchangeController.js is validator ko create request ke req.body fields check karne ke liye use karta hai.
import mongoose from "mongoose";

// Exchange request ke allowed fields validate karke normalized values deta hai, ya invalid input par error deta hai.
export const validateExchangeRequest = (body) => {
    // Missing, null, array ya non-object body ko reject karte hain, taaki field checks safe rahen.
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return { error: "Request body must be an object." };
    }

    // Sirf receiver, requestedSkill aur optional message client bhej sakta hai; sender, credits aur status protected hain.
    const allowedFields = ["receiver", "requestedSkill", "message"];
    const fields = Object.keys(body);

    if (fields.some((field) => !allowedFields.includes(field))) {
        return { error: "Request contains unsupported fields." };
    }

    if (typeof body.receiver !== "string" || !mongoose.isObjectIdOrHexString(body.receiver)) {
        return { error: "Receiver must be a valid MongoDB ObjectId." };
    }

    if (typeof body.requestedSkill !== "string") {
        return { error: "Requested skill must be a string." };
    }

    const requestedSkill = body.requestedSkill.trim();
    if (!requestedSkill || requestedSkill.length > 50) {
        return { error: "Requested skill must be between 1 and 50 characters." };
    }

    // Message optional hai; absent hone par empty string use hoti hai, lekin diya gaya value string aur 500 chars tak hona chahiye.
    let message = "";
    if (body.message !== undefined) {
        if (typeof body.message !== "string") {
            return { error: "Message must be a string." };
        }

        message = body.message.trim();
        if (message.length > 500) {
            return { error: "Message must be 500 characters or fewer." };
        }
    }

    return {
        values: {
            receiver: body.receiver,
            requestedSkill,
            message,
        },
    };
};
