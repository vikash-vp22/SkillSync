// Is model har exchange ke reserve, transfer ya refund ka credit record rakhta hai.
// creditService.js isse balance updates ke saath transaction me save karta hai.
import mongoose from "mongoose";

const creditTransactionSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        exchangeId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Exchange",
            required: true,
        },
        type: {
            type: String,
            enum: ["reserved", "transferred", "refunded"],
            required: true,
        },
        amount: {
            type: Number,
            required: true,
            min: 1,
        },
        direction: {
            type: String,
            enum: ["debit", "credit"],
            required: true,
        },
    },
    { timestamps: true }
);

// Ek exchange me reserve, transfer ya refund event do baar save nahi ho sakta.
creditTransactionSchema.index({ exchangeId: 1, type: 1 }, { unique: true });

const CreditTransaction = mongoose.model("CreditTransaction", creditTransactionSchema);

export default CreditTransaction;
