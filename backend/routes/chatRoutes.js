// Is router me exchange chat history ka protected endpoint define hota hai.
// server.js ise /api/chat par mount karta hai.
import express from "express";
import { getMessages } from "../controllers/chatController.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// Access Token verify karke sirf logged-in participant ko apni exchange messages tak pahunch deta hai.
router.get("/:exchangeId/messages", authMiddleware, getMessages);

export default router;
