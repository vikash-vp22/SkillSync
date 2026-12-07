// Is router me one-way exchange request endpoints hain; server.js ise /api/exchanges par mount karta hai.
import express from "express";
import {
    cancelExchange,
    acceptExchange,
    completeExchange,
    createExchange,
    getReceivedExchanges,
    getSentExchanges,
    rejectExchange,
} from "../controllers/exchangeController.js";
import authMiddleware from "../middleware/authMiddleware.js";

// Har route par authMiddleware pehle Access Token verify karta hai aur controller ke liye req.user set karta hai.
const router = express.Router();

// Ye routes request create/list karte hain ya pending request ko reject/cancel karte hain.
router.post("/", authMiddleware, createExchange);
router.get("/sent", authMiddleware, getSentExchanges);
router.get("/received", authMiddleware, getReceivedExchanges);
router.patch("/:id/reject", authMiddleware, rejectExchange);
router.patch("/:id/accept", authMiddleware, acceptExchange);
router.patch("/:id/cancel", authMiddleware, cancelExchange);
router.patch("/:id/complete", authMiddleware, completeExchange);

export default router;
