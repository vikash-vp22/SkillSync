// Is file me manual skill search handler hai; searchRoutes.js ise import karke authenticated endpoint se call karta hai.
import mongoose from "mongoose";
import User from "../models/User.js";
import { makePartialSkillPattern } from "../utils/skillUtils.js";

// req.query.skill ke basis par doosre users ki offered skills search karta hai, chahe account active ho ya inactive.
export const searchUsers = async (req, res) => {
    const skill = req.query.skill;

    // Search text ko non-empty aur 50 characters tak validate karte hain.
    if (typeof skill !== "string" || !skill.trim() || skill.trim().length > 50) {
        return res.status(400).json({ message: "Provide a skill search between 1 and 50 characters." });
    }

    if (!mongoose.isValidObjectId(req.user)) {
        return res.status(400).json({ message: "Invalid user ID." });
    }

    try {
        const pattern = makePartialSkillPattern(skill.trim());
        // Query sirf logged-in user ko exclude karke skillsOffered me partial match dhoondhti hai.
        const users = await User.find({
            _id: { $ne: req.user },
            "skillsOffered.name": pattern,
        }).select("name bio location profilePicture skillsOffered");

        const results = [];

        // Har result me sirf public profile fields aur search se match hui skills bhejte hain.
        for (const user of users) {
            const matchingSkills = [];
            for (const skillItem of user.skillsOffered) {
                if (pattern.test(skillItem.name)) matchingSkills.push(skillItem);
            }

            results.push({
                id: user._id,
                name: user.name,
                bio: user.bio,
                location: user.location,
                profilePicture: user.profilePicture,
                skillsOffered: matchingSkills,
            });
        }

        return res.status(200).json({ users: results });
    } catch (error) {
        console.error("Search users failed:", error);
        return res.status(500).json({ message: "Unable to search users." });
    }
};
