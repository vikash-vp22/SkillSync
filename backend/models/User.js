// Is model ko auth, profile, skill aur search controllers import karte hain.
import mongoose from "mongoose";

// Is file me User aur embedded skill schemas hain; authController.js, userController.js aur skillController.js inhe use karte hain.
// Skill alag collection me nahi, User document ke andar store hoti hai; automatic _id se ek skill ko baad me target kar sakte hain.
const skillSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
        maxlength: 50,
    },
});

// required khali ya missing name rokta hai, trim dono taraf ke spaces hatata hai, aur maxlength 50 characters ki limit lagata hai.
const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
        },
        password: {
            type: String,
            required: true,
        },
        bio: {
            type: String,
            default: "",
            maxlength: 500,
        },
        location: {
            type: String,
            default: "",
            maxlength: 100,
        },
        profilePicture: {
            type: String,
            default: "",
            validate: {
                validator: (value) => {
                    if (!value) return true;

                    try {
                        const url = new URL(value);
                        return url.protocol === "http:" || url.protocol === "https:";
                    } catch {
                        return false;
                    }
                },
                message: "Profile picture must be a valid HTTP or HTTPS URL.",
            },
        },
        profileImage: {
            type: String,
            default: "",
        },
        skillsToTeach: {
            type: [String],
            default: [],
        },
        skillsToLearn: {
            type: [String],
            default: [],
        },
        // Ye user jo skills sikha sakta hai unki list hai; skillController.js ise manage karta hai.
        // [] default se har naye User ke paas ready array hota hai; embedded skills isi User document me rehti hain.
        skillsOffered: {
            type: [skillSchema],
            default: [],
        },
        // Ye user jo skills seekhna chahta hai unki list hai; skillController.js ise manage karta hai.
        // Future exchange features is list ko doosre users ki offered skills ke saath use kar sakte hain.
        skillsWanted: {
            type: [skillSchema],
            default: [],
        },
        credits: {
            type: Number,
            default: 3,
            min: 0,
        },
        isActive: {
            type: Boolean,
            default: true,
        },
    },
    { timestamps: true }
);

const User = mongoose.model("User", userSchema);

export default User;
