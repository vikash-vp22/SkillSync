// Is application entry file se backend chalta hai; ye config, middleware aur route modules ko connect karta hai.
import express from "express";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Server } from "socket.io";
import cors from "cors";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import skillRoutes from "./routes/skillRoutes.js";
import searchRoutes from "./routes/searchRoutes.js";
import exchangeRoutes from "./routes/exchangeRoutes.js";
import creditRoutes from "./routes/creditRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import reviewRoutes from "./routes/reviewRoutes.js";
import setupChatSocket from "./sockets/chatSocket.js";

// dotenv defaults to override:false, isliye Render ke set kiye env vars local .env se overwrite nahi honge.
dotenv.config();

const isProduction = process.env.NODE_ENV === "production";
const backendDirectory = path.dirname(fileURLToPath(import.meta.url));
const frontendDistDirectory = path.resolve(backendDirectory, "../frontend/dist");

// Express app requests leta hai; neeche middleware request data parse karke routers tak pahunchate hain.
const app = express();
const server = createServer(app);
const socketOptions = {};
if (!isProduction) {
    // Local Vite origin ko allow karte hain; production me frontend aur Socket.IO same origin use karte hain.
    socketOptions.cors = { origin: "http://localhost:5173" };
}
const io = new Server(server, socketOptions);

// Socket.IO ko chat handlers se connect karte hain.
setupChatSocket(io);

// Local frontend alag port par chalta hai; production same-origin hai aur CORS ki zarurat nahi hoti.
if (!isProduction) {
    app.use(cors({
        origin: "http://localhost:5173",
        credentials: true,
    }));
}
app.use(express.json());
app.use(cookieParser());
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
// skillRoutes.js ke endpoints ab /api/skills prefix ke neeche available hain.
app.use("/api/skills", skillRoutes);
// searchRoutes.js manual skill search endpoint ko /api/search par mount karta hai.
app.use("/api/search", searchRoutes);
// Exchange endpoints ko /api/exchanges ke neeche route karte hain.
app.use("/api/exchanges", exchangeRoutes);
// creditRoutes.js balance aur history ko authenticated /api/credits endpoints par deta hai.
app.use("/api/credits", creditRoutes);
// Chat history route ko /api/chat prefix ke neeche available karta hai.
app.use("/api/chat", chatRoutes);
// Review endpoints ko /api/reviews prefix ke neeche mount karte hain.
app.use("/api/reviews", reviewRoutes);

if (isProduction) {
    // Built React files API routes ke baad serve hote hain, taaki /api requests Express routers tak pahunch sakein.
    app.use(express.static(frontendDistDirectory));

    // React Router ke page URLs index.html par aate hain; API aur Socket.IO paths ko fallback se alag rakhte hain.
    app.get("/{*path}", (req, res, next) => {
        if (
            req.path === "/api" || req.path.startsWith("/api/") ||
            req.path === "/socket.io" || req.path.startsWith("/socket.io/")
        ) {
            return next();
        }

        return res.sendFile(path.join(frontendDistDirectory, "index.html"));
    });
} else {
    app.get("/", (req, res) => {
        res.send("Welcome to SkillSync API");
    });
}

const PORT = Number(process.env.PORT) || 5000;

// Pehle MongoDB connect hota hai; uske baad HTTP aur Socket.IO server dono start hote hain.
connectDB()
    .then(() => {
        server.listen(PORT, () => {
            console.log(`Server running at http://localhost:${PORT}`);
        });
    })
    .catch((error) => {
        console.error("Failed to connect to MongoDB:", error.message);
        process.exit(1);
    });
