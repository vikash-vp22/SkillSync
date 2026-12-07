// Is model ko tokenService.js import karta hai, taaki har device ka refresh session alag store ho.
import mongoose from "mongoose";

// Is file me login sessions ka Mongoose schema hai; tokenService.js sessions ko create, rotate aur delete karta hai.
// Har document ek refresh token ka hash rakhta hai; expiresAt TTL index expired sessions ko MongoDB se saaf karta hai.
const sessionSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        refreshTokenHash: {
            type: String,
            required: true,
        },
        expiresAt: {
            type: Date,
            required: true,
        },
    },
    { timestamps: true }
);

sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const Session = mongoose.model("Session", sessionSchema);

export default Session;
