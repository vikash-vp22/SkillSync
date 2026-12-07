// Is router manual skill search ko /api/search endpoint par deta hai.
import express from "express";
import { searchUsers } from "../controllers/searchController.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// Auth middleware req.user set karta hai, phir controller search query process karta hai.
router.get("/", authMiddleware, searchUsers);

export default router;
