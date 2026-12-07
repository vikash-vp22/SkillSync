// Is config file ko server.js import karta hai, taaki app start se pehle MongoDB connection ban sake.
import mongoose from "mongoose";
import dns from "node:dns";

// Is file me MongoDB connection setup hai; server.js is function ko server start se pehle call karta hai.
dns.setServers(["8.8.8.8", "8.8.4.4"]);


// Ye function .env ke MONGO_URI se database connect karta hai; server.js ise import karke startup par call karta hai.
const connectDB = async () => {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB Connected");
};

export default connectDB;
