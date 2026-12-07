// Is file ke skill helpers skillController.js aur searchController.js me import hote hain.
import mongoose from "mongoose";

// Ye helpers skill names, request type aur MongoDB IDs ko consistently check karte hain.
// User-provided naam ko exact case-insensitive duplicate check ke liye safe RegExp me badalta hai.
export const makeSkillNamePattern = (name) =>
    new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");

// Partial search ke liye safe regex banata hai; searchController.js ka searchUsers ise call karta hai.
export const makePartialSkillPattern = (name) => new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");

// req.params.type ko User model ke offered ya wanted array me map karta hai.
export const getSkillArrayField = (type) => {
    if (type === "offered") return "skillsOffered";
    if (type === "wanted") return "skillsWanted";
    return null;
};

// req.user aur optional embedded skill ID validate karta hai; dono controllers ise use karte hain.
export const hasValidIds = (userId, skillId) => {
    if (!mongoose.isObjectIdOrHexString(userId)) return false;
    return skillId === undefined || mongoose.isObjectIdOrHexString(skillId);
};

