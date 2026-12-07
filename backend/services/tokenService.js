// Is service ko authController.js import karta hai; ye Session/User models aur token utilities ko coordinate karta hai.
import { createHash } from "node:crypto";
import jwt from "jsonwebtoken";
import Session from "../models/Session.js";
import User from "../models/User.js";
import { generateAccessToken, generateRefreshToken } from "../utils/generateTokens.js";

// Token ka SHA-256 hash banata hai; baaki service functions ise store, find aur revoke ke waqt use karte hain.
export const hashRefreshToken = (refreshToken) =>
    createHash("sha256").update(refreshToken).digest("hex");

// authController.js ka logout handler ise call karta hai; hash ke zariye sirf matching device session delete hota hai.
export const revokeRefreshTokenSession = async (refreshToken) =>
    Session.deleteOne({ refreshTokenHash: hashRefreshToken(refreshToken) });

// authController.js ke signup aur login handlers ise call karte hain; MongoDB me raw token ke bajaye hash save hota hai.
export const storeRefreshTokenSession = async (userId, refreshToken) => {
    const decodedToken = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);

    if (!decodedToken.exp) {
        throw new Error("Refresh token must include an expiration.");
    }

    // JWT expiry se session expiry set hoti hai, aur Session model ka TTL index baad me expired row hata deta hai.
    return Session.create({
        userId,
        refreshTokenHash: hashRefreshToken(refreshToken),
        expiresAt: new Date(decodedToken.exp * 1000),
    });
};

// authController.js ka refresh handler ise call karta hai; ye wahi session rotate karke original expiry rakhta hai.
export const rotateRefreshTokenSession = async (refreshToken) => {
    let decodedToken;

    try {
        decodedToken = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);
    } catch {
        return null;
    }

    if (!decodedToken.id) {
        return null;
    }

    const oldTokenHash = hashRefreshToken(refreshToken);
    const now = new Date();
    // User ID, purana hash aur future expiry teeno match hon tabhi active session milta hai.
    const session = await Session.findOne({
        userId: decodedToken.id,
        refreshTokenHash: oldTokenHash,
        expiresAt: { $gt: now },
    });

    if (!session) {
        return null;
    }

    const user = await User.findById(decodedToken.id);

    if (!user) {
        return null;
    }

    const remainingMilliseconds = session.expiresAt.getTime() - now.getTime();
    const remainingSeconds =
        Math.floor(session.expiresAt.getTime() / 1000) - Math.floor(now.getTime() / 1000);

    if (remainingMilliseconds <= 0 || remainingSeconds <= 0) {
        return null;
    }

    const newRefreshToken = generateRefreshToken(user._id, remainingSeconds);
    const newTokenHash = hashRefreshToken(newRefreshToken);
    // Purana hash aur future expiry filter me dobara check hote hain; concurrent rotation me sirf ek update jeetega.
    const updateResult = await Session.updateOne(
        {
            _id: session._id,
            userId: user._id,
            refreshTokenHash: oldTokenHash,
            expiresAt: { $gt: new Date() },
        },
        { $set: { refreshTokenHash: newTokenHash } }
    );

    if (updateResult.modifiedCount !== 1) {
        return null;
    }

    return {
        accessToken: generateAccessToken(user._id),
        refreshToken: newRefreshToken,
        remainingMilliseconds,
    };
};
