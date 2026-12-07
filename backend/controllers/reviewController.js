// Is controller completed exchange ke reviews add karta hai aur teacher ke reviews dikhata hai.
import mongoose from "mongoose";
import Review from "../models/Review.js";
import Exchange from "../models/Exchange.js";

// Future reviewRoutes.js ka POST handler learner ki taraf se ek completed exchange ka review save karega.
export const addReview = async (req, res) => {
    try {
        const exchangeId = req.body?.exchangeId;
        const rating = req.body?.rating;
        const comment = req.body?.comment;

        if (!mongoose.isObjectIdOrHexString(exchangeId)) {
            return res.status(400).json({ message: "Invalid exchange ID." });
        }
        if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
            return res.status(400).json({ message: "Rating must be an integer from 1 to 5." });
        }
        if (comment !== undefined && (typeof comment !== "string" || comment.trim().length > 500)) {
            return res.status(400).json({ message: "Comment must be 500 characters or fewer." });
        }

        // req.user sirf authenticated learner ka ID deta hai; Exchange se teacher ID li jati hai.
        const exchange = await Exchange.findById(exchangeId).select("sender receiver status");
        if (!exchange) return res.status(404).json({ message: "Exchange not found." });
        if (!exchange.sender.equals(req.user)) {
            return res.status(403).json({ message: "Only the learner can review this exchange." });
        }
        if (exchange.status !== "completed") {
            return res.status(409).json({ message: "Only completed exchanges can be reviewed." });
        }

        // Pehle duplicate check hota hai; unique exchangeId index concurrent duplicate reviews ko bhi rokta hai.
        const existingReview = await Review.findOne({ exchangeId });
        if (existingReview) return res.status(409).json({ message: "This exchange already has a review." });

        let reviewComment = "";
        if (comment !== undefined) reviewComment = comment.trim();

        const review = new Review({
            exchangeId,
            reviewerId: req.user,
            teacherId: exchange.receiver,
            rating,
            comment: reviewComment,
        });
        await review.save();

        return res.status(201).json({ review });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: "This exchange already has a review." });
        }
        if (error.name === "ValidationError" || error.name === "CastError") {
            return res.status(400).json({ message: error.message });
        }
        console.error("Add review failed:", error);
        return res.status(500).json({ message: "Unable to add review." });
    }
};

// Future reviewRoutes.js ka GET /:teacherId handler reviews aur unka average rating return karega.
export const getReviews = async (req, res) => {
    try {
        const teacherId = req.params.teacherId;
        if (!mongoose.isObjectIdOrHexString(teacherId)) {
            return res.status(400).json({ message: "Invalid teacher ID." });
        }

        const reviews = await Review.find({ teacherId }).sort({ createdAt: -1 });
        let ratingTotal = 0;
        for (const review of reviews) {
            ratingTotal += review.rating;
        }

        const totalReviews = reviews.length;
        let averageRating = 0;
        if (totalReviews > 0) averageRating = ratingTotal / totalReviews;

        return res.status(200).json({ reviews, averageRating, totalReviews });
    } catch (error) {
        console.error("Get reviews failed:", error);
        return res.status(500).json({ message: "Unable to retrieve reviews." });
    }
};
