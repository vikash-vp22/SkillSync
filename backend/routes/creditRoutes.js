// Is router logged-in user ke credit balance aur history endpoints deta hai.
import express from "express";
import { getBalance, getHistory } from "../controllers/creditController.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// Authentication req.user set karti hai, isliye user sirf apna credit data dekh sakta hai.
router.get("/balance", authMiddleware, getBalance);
router.get("/history", authMiddleware, getHistory);

export default router;
