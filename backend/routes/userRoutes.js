// Is file me profile endpoints hain; server.js ise /api/users prefix par register karta hai.
import express from "express";
import { getProfile, updateProfile } from "../controllers/userController.js";
import authMiddleware from "../middleware/authMiddleware.js";

// Router userController.js ke profile handlers ko authMiddleware ke peeche rakhta hai.
const router = express.Router();

// Middleware pehle req.user set karta hai, phir userController ka profile function chalta hai.
router.get("/profile", authMiddleware, getProfile);
router.patch("/profile", authMiddleware, updateProfile);

export default router;
