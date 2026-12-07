// Is file ke handlers skillRoutes.js me register hain; ye requests validate karke skillService/User model use karte hain.
import mongoose from "mongoose";
import User from "../models/User.js";
import { addSkillToUser } from "../services/skillService.js";
import { validateSkillFields } from "../validators/skillValidator.js";
import { getSkillArrayField, hasValidIds, makeSkillNamePattern } from "../utils/skillUtils.js";

// Offered aur wanted dono POST routes is helper ko call karke apni skill list me skill add karte hain.
const addSkill = async (req, res, arrayField, skillType) => {
    const validation = validateSkillFields(req.body);
    if (validation.error) return res.status(400).json({ message: validation.error });
    if (!hasValidIds(req.user)) return res.status(400).json({ message: "Invalid user ID." });

    try {
        const result = await addSkillToUser(req.user, arrayField, validation.values);
        if (result.error === "notFound") return res.status(404).json({ message: "User not found." });
        if (result.error === "duplicate") {
            return res.status(409).json({ message: `This ${skillType} skill already exists.` });
        }

        return res.status(201).json({ [arrayField]: result.user[arrayField] });
    } catch (error) {
        if (error.name === "ValidationError" || error.name === "CastError") {
            return res.status(400).json({ message: error.message });
        }
        console.error(`Add ${skillType} skill failed:`, error);
        return res.status(500).json({ message: `Unable to add ${skillType} skill.` });
    }
};

// skillRoutes.js ka POST /offered route ise call karta hai.
export const addOfferedSkill = (req, res) => addSkill(req, res, "skillsOffered", "offered");

// skillRoutes.js ka POST /wanted route ise call karta hai; validated skill apne user ki wanted list me add hoti hai.
export const addWantedSkill = (req, res) => addSkill(req, res, "skillsWanted", "wanted");

// skillRoutes.js ka GET / route ise call karta hai; req.user wale account ki dono skill lists return hoti hain.
export const getSkills = async (req, res) => {
    if (!hasValidIds(req.user)) return res.status(400).json({ message: "Invalid user ID." });

    try {
        // Sirf skill arrays select karne se password aur unrelated user data response me nahi aata.
        const user = await User.findById(req.user).select("skillsOffered skillsWanted");
        if (!user) return res.status(404).json({ message: "User not found." });

        return res.status(200).json({
            skillsOffered: user.skillsOffered,
            skillsWanted: user.skillsWanted,
        });
    } catch (error) {
        console.error("Get skills failed:", error);
        return res.status(500).json({ message: "Unable to retrieve skills." });
    }
};

// skillRoutes.js ka PATCH /:type/:skillId route ise call karta hai; req.params se apni embedded skill target hoti hai.
export const updateSkill = async (req, res) => {
    const arrayField = getSkillArrayField(req.params.type);
    if (!arrayField) return res.status(400).json({ message: "Type must be offered or wanted." });

    const validation = validateSkillFields(req.body, { partial: true });
    if (validation.error) return res.status(400).json({ message: validation.error });
    if (!hasValidIds(req.user, req.params.skillId)) {
        return res.status(400).json({ message: "Invalid user or skill ID." });
    }

    try {
        const namePattern = makeSkillNamePattern(validation.values.name);
        const filter = { _id: req.user, [`${arrayField}._id`]: req.params.skillId };

        // Existing skill ko duplicate na ginen, lekin array ke baaki same-name skills update ko rok dete hain.
        filter[arrayField] = {
            $not: {
                $elemMatch: {
                    _id: { $ne: new mongoose.Types.ObjectId(req.params.skillId) },
                    name: namePattern,
                },
            },
        };

        // Positional $ sirf matched embedded ID ka name set karta hai; validators schema limit enforce karte hain.
        const user = await User.findOneAndUpdate(
            filter,
            { $set: { [`${arrayField}.$.name`]: validation.values.name } },
            { new: true, runValidators: true, projection: { [arrayField]: 1 } }
        );

        if (!user) {
            if (!(await User.exists({ _id: req.user }))) {
                return res.status(404).json({ message: "User not found." });
            }
            const existingSkill = await User.exists({
                _id: req.user,
                [`${arrayField}._id`]: req.params.skillId,
            });
            if (!existingSkill) return res.status(404).json({ message: "Skill not found." });
            return res.status(409).json({ message: "A skill with this name already exists." });
        }

        return res.status(200).json({ [arrayField]: user[arrayField] });
    } catch (error) {
        if (error.name === "ValidationError" || error.name === "CastError") {
            return res.status(400).json({ message: error.message });
        }
        console.error("Update skill failed:", error);
        return res.status(500).json({ message: "Unable to update skill." });
    }
};

// skillRoutes.js ka DELETE /:type/:skillId route ise call karta hai; req.params se ek embedded skill delete hoti hai.
export const deleteSkill = async (req, res) => {
    const arrayField = getSkillArrayField(req.params.type);
    if (!arrayField) return res.status(400).json({ message: "Type must be offered or wanted." });
    if (!hasValidIds(req.user, req.params.skillId)) {
        return res.status(400).json({ message: "Invalid user or skill ID." });
    }

    try {
        // $pull selected array se matching embedded _id hatata hai; query req.user se ownership enforce karti hai.
        const user = await User.findOneAndUpdate(
            { _id: req.user, [`${arrayField}._id`]: req.params.skillId },
            { $pull: { [arrayField]: { _id: req.params.skillId } } },
            { new: true, runValidators: true, projection: { [arrayField]: 1 } }
        );

        if (!user) {
            if (!(await User.exists({ _id: req.user }))) {
                return res.status(404).json({ message: "User not found." });
            }
            return res.status(404).json({ message: "Skill not found." });
        }

        return res.status(200).json({ [arrayField]: user[arrayField] });
    } catch (error) {
        if (error.name === "CastError") return res.status(400).json({ message: error.message });
        console.error("Delete skill failed:", error);
        return res.status(500).json({ message: "Unable to delete skill." });
    }
};
