// Is file ke profile handlers userRoutes.js me import hote hain aur User model se data read/update karte hain.
import User from "../models/User.js";
import { validateProfileUpdates } from "../validators/profileValidator.js";

// Is function ko userRoutes.js ka GET /profile route call karta hai; req.user authMiddleware set karta hai.
export const getProfile = async (req, res) => {
    try {
        // Sirf public profile fields select karte hain, taaki password aur private data response me na aaye.
        const user = await User.findById(req.user).select(
            "name email bio location profilePicture credits createdAt"
        );

        if (!user) {
            return res.status(404).json({ message: "User not found." });
        }

        return res.status(200).json({
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                bio: user.bio,
                location: user.location,
                profilePicture: user.profilePicture,
                credits: user.credits,
                createdAt: user.createdAt,
            },
        });
    } catch (error) {
        console.error("Get profile failed:", error);
        return res.status(500).json({ message: "Unable to retrieve profile." });
    }
};

// Is function ko userRoutes.js ka PATCH /profile route call karta hai; ye allowed profile fields update karta hai.
export const updateProfile = async (req, res) => {
    try {
        // Validator req.body ko check karta hai aur normalized values ya 400 ke liye error deta hai.
        const validation = validateProfileUpdates(req.body);
        if (validation.error) return res.status(400).json({ message: validation.error });

        // req.user ke ID se sirf logged-in user milta hai; usi document me allowed values save hoti hain.
        const user = await User.findById(req.user);

        if (!user) {
            return res.status(404).json({ message: "User not found." });
        }

        // Validator se aaye sirf allowed profile fields user document par set hote hain.
        for (const field of Object.keys(validation.values)) {
            user[field] = validation.values[field];
        }
        await user.save();

        return res.status(200).json({
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                bio: user.bio,
                location: user.location,
                profilePicture: user.profilePicture,
                credits: user.credits,
                createdAt: user.createdAt,
            },
        });
    } catch (error) {
        // Mongoose validation error client input se ho sakta hai, isliye use 400 response milta hai.
        if (error.name === "ValidationError") {
            return res.status(400).json({ message: error.message });
        }

        console.error("Update profile failed:", error);
        return res.status(500).json({ message: "Unable to update profile." });
    }
};
