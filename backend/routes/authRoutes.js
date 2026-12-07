// Is file me auth endpoints hain; server.js ise /api/auth prefix par register karta hai.
import express from "express";
import { login, logout, refresh, signup } from "../controllers/authController.js";

// Router authController.js ke exported handlers ko URL paths se connect karta hai.
const router = express.Router();

// Ye routes authController.js ke functions ko call karte hain; refresh aur logout HttpOnly cookie use karte hain.
router.post("/signup", signup);
router.post("/login", login);
router.post("/refresh", refresh);
router.post("/logout", logout);
export default router;
