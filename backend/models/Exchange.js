// Is model me learner aur teacher ke beech one-way, credit-based exchange request store hoti hai.
// exchangeService.js status aur reservation manage karta hai; yahan schema validations aur defaults define hain.
import mongoose from "mongoose";

const exchangeSchema = new mongoose.Schema(
    {
        // Sender learner hai jo requested skill seekhna chahta hai; ref User document ko point karta hai.
        sender: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        // Receiver teacher hai jo requested skill sikha sakta hai; ref User document ko point karta hai.
        receiver: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        // Learner ki requested skill zaruri hai, spaces trim hote hain aur naam 50 characters tak hota hai.
        requestedSkill: {
            type: String,
            required: true,
            trim: true,
            maxlength: 50,
        },
        // Har nayi exchange request ki fixed cost ek credit hoti hai.
        credits: {
            type: Number,
            required: true,
            enum: [1],
            default: 1,
            immutable: true,
        },
        // Acceptance par learner se nikala gaya credit yahan reserve ke roop me record hota hai.
        reservedCredits: {
            type: Number,
            enum: [0, 1],
            default: 0,
            min: 0,
        },
        // Dono participants apni alag confirmation bhejte hain; completion tabhi hota hai jab dono true hon.
        senderConfirmed: {
            type: Boolean,
            default: false,
        },
        receiverConfirmed: {
            type: Boolean,
            default: false,
        },
        // Status teacher ke jawab aur exchange completion ka current stage batata hai.
        status: {
            type: String,
             required: true,
            enum: ["pending", "accepted", "rejected", "cancelled", "completed"],
            default: "pending",
        },
        // Optional note trim hota hai, 500 characters tak ho sakta hai, aur na dene par empty rehta hai.
        message: {
            type: String,
            trim: true,
            maxlength: 500,
            default: "",
        },
    },
    { timestamps: true }
);

// Active requests ke liye same learner, teacher aur skill ka duplicate rokta hai; collation case ko ignore karti hai.
// Partial index rejected, cancelled aur completed requests ko include nahi karta, isliye baad me nayi request ho sakti hai.
exchangeSchema.index(
    { sender: 1, receiver: 1, requestedSkill: 1 },
    {
        unique: true,
        collation: { locale: "en", strength: 2 },
        partialFilterExpression: { status: { $in: ["pending", "accepted"] } },
    }
);

// Validation dono user IDs compare karti hai, taaki learner khud ko teacher ke roop me request na bheje.
exchangeSchema.pre("validate", function () {
    if (this.sender && this.receiver && this.sender.equals(this.receiver)) {
        this.invalidate("receiver", "Sender and receiver must be different users.");
    }
});

const Exchange = mongoose.model("Exchange", exchangeSchema);

export default Exchange;
