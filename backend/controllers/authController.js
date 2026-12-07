// Is file ke exported handlers authRoutes.js me import hote hain aur HTTP requests process karte hain.
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import {
    revokeRefreshTokenSession,
    rotateRefreshTokenSession,
    storeRefreshTokenSession,
} from "../services/tokenService.js";
import {
    clearRefreshTokenCookie,
    setRefreshTokenCookie,
} from "../utils/cookieUtils.js";
import generateTokens, { generateAccessToken } from "../utils/generateTokens.js";

// Is function ko authRoutes.js ka /signup route call karta hai; ye account bana kar tokens aur session setup karta hai.
export const signup = async (req, res) => {
    try {
        // req.body client se aata hai; missing required data par API 400 response deti hai.
        const name = req.body?.name;
        const email = req.body?.email;
        const password = req.body?.password;

        if (
            typeof name !== "string" || !name.trim() ||
            typeof email !== "string" || !email.trim() ||
            typeof password !== "string" || !password
        ) {
            return res.status(400).json({ message: "Name, email, and password are required." });
        }

        const cleanEmail = email.trim().toLowerCase();

        const existingUser = await User.findOne({ email: cleanEmail });

        if (existingUser) {
            return res.status(409).json({ message: "An account with this email already exists." });
        }

        // Password hash karke save hota hai, plain password MongoDB me store nahi hota.
        const hashedPassword = await bcrypt.hash(password, 10);
        const user = new User({
            name,
            email: cleanEmail,
            password: hashedPassword,
            credits: 3,
        });

        await user.save();

        // generateTokens pair deta hai; tokenService refresh token ka hash session me store karta hai.
        const { accessToken, refreshToken } = generateTokens(user._id);
        await storeRefreshTokenSession(user._id, refreshToken);
        setRefreshTokenCookie(res, refreshToken);

        return res.status(201).json({
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                credits: user.credits,
            },
            accessToken,
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: "An account with this email already exists." });
        }
        console.error("Signup failed:", error);
        return res.status(500).json({ message: "Unable to create account." });
    }
};

// Is function ko authRoutes.js ka /login route call karta hai; ye password verify karke naya session banata hai.
export const login = async (req, res) => {
    try {
        const email = req.body?.email;
        const password = req.body?.password;

        if (typeof email !== "string" || !email.trim() || typeof password !== "string" || !password) {
            return res.status(400).json({ message: "Email and password are required." });
        }

        const cleanEmail = email.trim().toLowerCase();
        const user = await User.findOne({ email: cleanEmail });

        // bcrypt.compare client password ko stored hash se milata hai; mismatch par 401 response aata hai.
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ message: "Invalid email or password." });
        }

        // Naye login ke liye token pair banta hai aur refresh token ka hash session me save hota hai.
        const { accessToken, refreshToken } = generateTokens(user._id);
        await storeRefreshTokenSession(user._id, refreshToken);
        setRefreshTokenCookie(res, refreshToken);

        return res.status(200).json({
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                credits: user.credits,
            },
            accessToken,
        });
    } catch (error) {
        console.error("Login failed:", error);
        return res.status(500).json({ message: "Unable to log in." });
    }
};

// Is function ko authRoutes.js ka /refresh route call karta hai; ye cookie token rotate karke naya Access Token deta hai.
export const refresh = async (req, res) => {
    try {
        // cookie-parser refresh token ko req.cookies me deta hai; raw token JSON me return nahi hota.
        const refreshToken = req.cookies?.refreshToken;

        if (!refreshToken) {
            return res.status(401).json({ message: "Unauthorized." });
        }

        // tokenService purana session verify karke usi session me hash ko atomically replace karta hai.
        const rotatedTokens = await rotateRefreshTokenSession(refreshToken);

        if (!rotatedTokens) {
            return res.status(401).json({ message: "Unauthorized." });
        }

        setRefreshTokenCookie(
            res,
            rotatedTokens.refreshToken,
            rotatedTokens.remainingMilliseconds
        );

        return res.status(200).json({ accessToken: rotatedTokens.accessToken });
    } catch (error) {
        console.error("Token refresh failed:", error);
        return res.status(500).json({ message: "Unable to refresh access token." });
    }
};

// Is function ko authRoutes.js ka /logout route call karta hai; cookie ke matching session ko revoke karke cookie clear karta hai.
export const logout = async (req, res) => {
    const refreshToken = req.cookies?.refreshToken;

    try {
        // Cookie na ho tab bhi logout idempotent hai; token ho toh sirf uska session delete hota hai.
        if (refreshToken) {
            await revokeRefreshTokenSession(refreshToken);
        }

        clearRefreshTokenCookie(res);
        return res.status(200).json({ message: "Logged out successfully." });
    } catch (error) {
        console.error("Logout failed:", error);
        clearRefreshTokenCookie(res);
        return res.status(500).json({ message: "Unable to log out." });
    }
};
