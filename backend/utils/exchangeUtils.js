// Is utility ko exchangeService.js aur creditService.js common errors aur IDs ke liye use karte hain.
import mongoose from "mongoose";

// Exchange service ke business errors ko ek hi response shape me rakhta hai.
export const businessError = (status, message) => ({ error: { status, message } });

// Required user ID aur optional exchange ID validate karta hai; IDs ObjectId ya 24-character hex string ho sakte hain.
export const hasValidIds = (userId, exchangeId) => {
    if (!mongoose.isObjectIdOrHexString(userId)) return false;
    return exchangeId === undefined || mongoose.isObjectIdOrHexString(exchangeId);
};
