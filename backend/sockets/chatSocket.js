// Is file Socket.IO chat ko Access Token aur exchange participants tak restrict karta hai.
// server.js setupChatSocket() ko Socket.IO server ke saath call karta hai.
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import Exchange from "../models/Exchange.js";
import Message from "../models/Message.js";

// Join aur send dono events ke liye exchange ID aur participant membership check karta hai.
const getExchangeAccessError = async (exchangeId, userId) => {
    if (!mongoose.isObjectIdOrHexString(exchangeId)) {
        return "Invalid exchange ID.";
    }

    const exchange = await Exchange.findById(exchangeId).select("sender receiver");
    if (!exchange) return "Exchange not found.";

    const loggedInUserId = new mongoose.Types.ObjectId(userId);
    const isParticipant = exchange.sender.equals(loggedInUserId) || exchange.receiver.equals(loggedInUserId);
    if (!isParticipant) return "You are not part of this exchange.";

    return null;
};

// Socket.IO connection par Access Token verify karke chat events register karta hai.
export default function setupChatSocket(io) {
    // Handshake par token verify hota hai; invalid ya expired token connection ko reject karta hai.
    io.use((socket, next) => {
        let token = socket.handshake.auth?.token;

        if (typeof token !== "string" || !token.trim()) {
            const authorization = socket.handshake.headers.authorization;
            const [scheme, headerToken, ...extraParts] = authorization?.trim().split(/\s+/) ?? [];
            if (scheme === "Bearer" && headerToken && extraParts.length === 0) token = headerToken;
        }

        if (typeof token !== "string" || !token.trim()) return next(new Error("Unauthorized."));

        try {
            const decodedToken = jwt.verify(token.trim(), process.env.ACCESS_TOKEN_SECRET);
            if (!mongoose.isObjectIdOrHexString(decodedToken.id) || !decodedToken.exp) {
                return next(new Error("Unauthorized."));
            }

            // Verified identity socket par store hoti hai; client ke message payload se sender ID nahi li jati.
            socket.userId = decodedToken.id;
            socket.tokenExpiresAt = decodedToken.exp * 1000;
            return next();
        } catch {
            return next(new Error("Unauthorized."));
        }
    });

    io.on("connection", (socket) => {
        // Expiry ke baad connection band karte hain, taaki joined room messages aage receive na hon.
        const expiryTimer = setTimeout(
            () => socket.disconnect(true),
            Math.max(0, socket.tokenExpiresAt - Date.now())
        );

        // Event aane par expiry dobara check hoti hai; expired socket ab action nahi kar sakta.
        const tokenExpired = () => {
            if (Date.now() < socket.tokenExpiresAt) return false;
            socket.emit("chatError", { message: "Unauthorized." });
            socket.disconnect(true);
            return true;
        };

        // Sirf exchange ke participants ko uske private room me join karne dete hain.
        socket.on("joinRoom", async (payload) => {
            if (tokenExpired()) return;

            const exchangeId = typeof payload === "string" ? payload : payload?.exchangeId;
            try {
                const accessError = await getExchangeAccessError(exchangeId, socket.userId);
                if (accessError) {
                    socket.emit("chatError", { message: accessError });
                    return;
                }

                await socket.join(`exchange:${exchangeId}`);
            } catch (error) {
                console.error("Join chat room failed:", error);
                socket.emit("chatError", { message: "Unable to join this chat." });
            }
        });

        // Message save karke usi authorized exchange room ke participants ko bhejte hain.
        socket.on("sendMessage", async (payload) => {
            if (tokenExpired()) return;

            if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
                socket.emit("chatError", { message: "Invalid message data." });
                return;
            }

            const { exchangeId, text } = payload;
            if (typeof text !== "string") {
                socket.emit("chatError", { message: "Message text must be a string." });
                return;
            }

            const cleanText = text.trim();
            if (!cleanText || cleanText.length > 1000) {
                socket.emit("chatError", { message: "Message must be between 1 and 1000 characters." });
                return;
            }

            try {
                const accessError = await getExchangeAccessError(exchangeId, socket.userId);
                if (accessError) {
                    socket.emit("chatError", { message: accessError });
                    return;
                }

                // Sender ID verified socket se aata hai, isliye client kisi aur user ke naam se message nahi bhej sakta.
                const savedMessage = await Message.create({
                    exchangeId,
                    senderId: socket.userId,
                    text: cleanText,
                });
                const roomName = `exchange:${exchangeId}`;
                await socket.join(roomName);
                io.to(roomName).emit("receiveMessage", savedMessage);
            } catch (error) {
                console.error("Send chat message failed:", error);
                socket.emit("chatError", { message: "Unable to send message." });
            }
        });

        socket.on("disconnect", () => clearTimeout(expiryTimer));
    });
}
