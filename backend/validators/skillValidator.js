// Is validator file ko skillController.js import karta hai, taaki skill input rules ek jagah rahen.
// Add ke waqt name zaruri hai; partial update me bhi kam se kam ek supported field dena hota hai.
// skillController.js ise add aur rename se pehle call karta hai; ye name trim karke validation result deta hai.
export const validateSkillFields = (body, { partial = false } = {}) => {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return { error: "Request body must be an object." };
    }

    const allowedFields = ["name"];
    const fields = Object.keys(body);

    if (fields.some((field) => !allowedFields.includes(field))) {
        return { error: "Request contains unsupported fields." };
    }

    if (fields.length === 0) {
        return { error: partial ? "At least one skill field is required." : "Skill fields are required." };
    }

    if (typeof body.name !== "string") {
        return { error: "Skill name must be a string." };
    }

    const name = body.name.trim();
    if (!name || name.length > 50) {
        return { error: "Skill name must be between 1 and 50 characters." };
    }

    return { values: { name } };
};
