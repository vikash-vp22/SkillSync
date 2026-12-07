// Is controller credit balance aur history ke HTTP requests ko creditService.js se jodta hai.
import { getCreditBalance, getCreditHistory } from "../services/creditService.js";

// creditRoutes.js ka GET /balance route ise call karta hai.
export const getBalance = async (req, res) => {
    try {
        const result = await getCreditBalance(req.user);
        if (result.error) return res.status(result.error.status).json({ message: result.error.message });
        return res.status(200).json({ credits: result.data.credits });
    } catch (error) {
        console.error("Get credit balance failed:", error);
        return res.status(500).json({ message: "Unable to retrieve credit balance." });
    }
};

// creditRoutes.js ka GET /history route ise call karta hai.
export const getHistory = async (req, res) => {
    try {
        const result = await getCreditHistory(req.user);
        if (result.error) return res.status(result.error.status).json({ message: result.error.message });
        return res.status(200).json({ transactions: result.data });
    } catch (error) {
        console.error("Get credit history failed:", error);
        return res.status(500).json({ message: "Unable to retrieve credit history." });
    }
};
