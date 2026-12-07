// chatRoutes.js ka GET /:exchangeId/messages route is controller ko call karta hai.
// Ye logged-in exchange participant ko us conversation ki history deta hai.
import mongoose from "mongoose";
import Exchange from "../models/Exchange.js";
import Message from "../models/Message.js";

// Exchange participants ki purani messages oldest-first laakar JSON me return karta hai.
export const getMessages = async (req, res) => {
    try {
        // req.user authMiddleware se logged-in user ID deta hai; req.params me route ka exchange ID hota hai.
        const userId = req.user;
        const { exchangeId } = req.params;

        if (!mongoose.isObjectIdOrHexString(exchangeId)) {
            return res.status(400).json({ message: "Invalid exchange ID." });
        }
        if (!mongoose.isObjectIdOrHexString(userId)) {
            return res.status(401).json({ message: "Unauthorized." });
        }

        // Exchange record se participants check karte hain, taaki doosre users chat na dekh saken.
        const exchange = await Exchange.findById(exchangeId).select("sender receiver");
        if (!exchange) return res.status(404).json({ message: "Exchange not found." });

        const loggedInUserId = new mongoose.Types.ObjectId(userId);
        const isParticipant = exchange.sender.equals(loggedInUserId) || exchange.receiver.equals(loggedInUserId);
        if (!isParticipant) return res.status(403).json({ message: "You are not part of this exchange." });
        // Sirf is exchange ke messages fetch karte hain aur createdAt se purana message pehle rakhte hain.
        const messages = await Message.find({ exchangeId })
            .select("senderId text createdAt updatedAt")
            .sort({ createdAt: 1 });

        return res.status(200).json({ messages });
    } catch (error) {
        console.error("Get chat messages failed:", error);
        return res.status(500).json({ message: "Unable to retrieve chat messages." });
    }
};
