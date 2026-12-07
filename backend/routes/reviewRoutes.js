// Is router teacher reviews add aur read karne ke protected endpoints deta hai.
import express from "express";
import { addReview, getReviews } from "../controllers/reviewController.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// Authentication req.user set karti hai, jise addReview learner verify karne me use karta hai.
router.post("/", authMiddleware, addReview);
router.get("/:teacherId", authMiddleware, getReviews);

export default router;
