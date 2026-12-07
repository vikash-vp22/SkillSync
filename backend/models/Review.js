// Is model me completed exchange ke liye user ka review save hota hai.
import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
    {
        exchangeId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Exchange",
            required: true,
            unique: true,
        },
        reviewerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        teacherId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        // Rating integer hona chahiye aur 1 se 5 ke beech hona chahiye.
        rating: {
            type: Number,
            required: true,
            min: 1,
            max: 5,
            validate: Number.isInteger,
        },
        // Optional comment trim hota hai aur 500 characters tak ho sakta hai.
        comment: {
            type: String,
            trim: true,
            maxlength: 500,
        },
    },
    { timestamps: true }
);

const Review = mongoose.model("Review", reviewSchema);

export default Review;
