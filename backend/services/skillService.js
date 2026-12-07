// Is service ko skillController.js import karta hai; common atomic skill-add database operation yahan hai.
import User from "../models/User.js";
import { makeSkillNamePattern } from "../utils/skillUtils.js";

// skillController.js ke offered/wanted handlers ise call karte hain; type ke array me skill atomically add karta hai.
export const addSkillToUser = async (userId, arrayField, skill) => {
    const namePattern = makeSkillNamePattern(skill.name);

    // Duplicate na ho tabhi $push chalta hai; MongoDB ek document update ko atomic rakhta hai.
    const user = await User.findOneAndUpdate(
        { _id: userId, [arrayField]: { $not: { $elemMatch: { name: namePattern } } } },
        { $push: { [arrayField]: skill } },
        { new: true, runValidators: true, projection: { [arrayField]: 1 } }
    );

    if (user) return { user };

    // Null result user missing ya duplicate dono ho sakta hai; exists query in cases ko alag karti hai.
    if (!(await User.exists({ _id: userId }))) return { error: "notFound" };
    return { error: "duplicate" };
};
