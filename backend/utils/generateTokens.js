// Is file ke token functions authController.js aur tokenService.js me import hote hain.
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";

// Ye function user ID se 15-minute Access Token banata hai; tokenService.js rotation me aur authController.js refresh me use karta hai.
export const generateAccessToken = (userId) =>
    jwt.sign({ id: userId }, process.env.ACCESS_TOKEN_SECRET, {
        expiresIn: "15m",
    });

// Ye function unique jti wala Refresh Token banata hai; neeche generateTokens aur tokenService.js ise call karte hain.
export const generateRefreshToken = (userId, expiresIn = "7d") =>
    jwt.sign({ id: userId }, process.env.REFRESH_TOKEN_SECRET, {
        expiresIn,
        jwtid: randomUUID(),
    });

// Signup aur login ke liye token pair banata hai; authController.js ise default export ke roop me import karta hai.
const generateTokens = (userId) => {
    const accessToken = generateAccessToken(userId);
    const refreshToken = generateRefreshToken(userId);

    return { accessToken, refreshToken };
};

export default generateTokens;
