// Is file me skills endpoints hain; server.js ise /api/skills prefix par register karta hai.
import express from "express";
import {
    addOfferedSkill,
    addWantedSkill,
    deleteSkill,
    getSkills,
    updateSkill,
} from "../controllers/skillController.js";
import authMiddleware from "../middleware/authMiddleware.js";

// Is router ke skill endpoints server.js me /api/skills par mount hote hain.
// Har route authMiddleware chalata hai, taaki controller ko logged-in user ka req.user mile.
const router = express.Router();

// Ye route logged-in user ki skillsOffered list me ek skill add karta hai.
router.post("/offered", authMiddleware, addOfferedSkill);
// Ye route logged-in user ki skillsWanted list me ek skill add karta hai.
router.post("/wanted", authMiddleware, addWantedSkill);
// Ye route logged-in user ki offered aur wanted dono lists deta hai.
router.get("/", authMiddleware, getSkills);
// Ye routes req.params.type aur req.params.skillId se ek embedded skill ko update ya delete karte hain.
router.patch("/:type/:skillId", authMiddleware, updateSkill);
router.delete("/:type/:skillId", authMiddleware, deleteSkill);

export default router;
