// Is validator file ko userController.js import karta hai, taaki profile input rules controller se alag rahen.
// Ye sirf allowed profile values return karta hai; invalid input par error message deta hai.
export const validateProfileUpdates = (updates) => {
    const allowedFields = ["name", "bio", "location", "profilePicture"];

    if (!updates || typeof updates !== "object" || Array.isArray(updates)) {
        return { error: "Request body must be an object." };
    }

    const fields = Object.keys(updates);
    if (fields.length === 0) {
        return { error: "At least one profile field is required." };
    }

    if (fields.some((field) => !allowedFields.includes(field))) {
        return { error: "Request contains unsupported fields." };
    }

    const values = {};

    for (const [field, value] of Object.entries(updates)) {
        if (typeof value !== "string") {
            return { error: `${field} must be a string.` };
        }

        const trimmedValue = value.trim();
        let maxLength = Infinity;
        if (field === "bio") {
            maxLength = 500;
        } else if (field === "location") {
            maxLength = 100;
        }

        if (trimmedValue.length > maxLength) {
            return { error: `${field} exceeds its maximum length.` };
        }

        if (field === "name" && !trimmedValue) {
            return { error: "Name cannot be empty." };
        }

        if (field === "profilePicture" && trimmedValue) {
            try {
                const url = new URL(trimmedValue);
                if (url.protocol !== "http:" && url.protocol !== "https:") {
                    throw new Error("Unsupported URL protocol.");
                }
            } catch {
                return { error: "Profile picture must be a valid HTTP or HTTPS URL." };
            }
        }

        values[field] = trimmedValue;
    }

    return { values };
};
