// Is model me exchange chat ke text messages store hote hain.
// Har message ek Exchange aur bhejne wale User se linked hota hai.
import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
    {
        // Exchange reference batata hai ki message kis chat conversation ka hissa hai.
        exchangeId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Exchange",
            required: true,
        },
        // User reference batata hai ki message kis participant ne bheja.
        senderId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        // User ka free-text message required hai, trim hota hai aur 1000 characters tak ho sakta hai.
        text: {
            type: String,
            required: true,
            trim: true,
            maxlength: 1000,
        },
    },
    { timestamps: true }
);

// Is index se ek exchange ke messages date ke hisaab se jaldi milte hain.
messageSchema.index({ exchangeId: 1, createdAt: 1 });

const Message = mongoose.model("Message", messageSchema);

export default Message;
