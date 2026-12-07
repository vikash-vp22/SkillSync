// Ye middleware auth ke baad protected user, skill, search, exchange, credit aur chat routes me use hota hai.
import jwt from "jsonwebtoken";

// Ye Access Token verify karke user ID req.user me rakhta hai, jise aage controller use karta hai.
const authMiddleware = (req, res, next) => {
    const authorization = req.headers.authorization;
    const [scheme, token, ...extraParts] = authorization?.trim().split(/\s+/) ?? [];

    if (scheme !== "Bearer" || !token || extraParts.length > 0) {
        return res.status(401).json({ message: "Unauthorized." });
    }

    try {
        const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
        req.user = decoded.id;
        // Token sahi hai, isliye next() request ko route ke controller tak bhejta hai.
        return next();
    } catch {
        return res.status(401).json({ message: "Unauthorized." });
    }
};

export default authMiddleware;
