// Is controller ko exchangeRoutes.js call karta hai; ye HTTP request ko validator aur service se jodta hai.
import { validateExchangeRequest } from "../validators/exchangeValidator.js";
import {
    cancelPendingRequest,
    acceptExchangeRequest,
    createExchangeRequest,
    confirmExchangeCompletion,
    getReceivedRequests,
    getSentRequests,
    rejectExchangeRequest,
} from "../services/exchangeService.js";

// Ye internal helper service ke business error ko uske status code aur message ke saath HTTP response banata hai.
const sendBusinessError = (res, result) =>
    res.status(result.error.status).json({ message: result.error.message });

// exchangeRoutes.js ka POST / route ise call karta hai; req.user learner ID aur req.body request details deta hai.
export const createExchange = async (req, res) => {
    try {
        // Pehle req.body validate hota hai; invalid input par service call kiye bina 400 response return hota hai.
        const validation = validateExchangeRequest(req.body);
        if (validation.error) return res.status(400).json({ message: validation.error });

        // Auth middleware ka req.user sender banta hai; validated values service ko database rules chalane ke liye milti hain.
        const result = await createExchangeRequest(req.user, validation.values);
        if (result.error) return sendBusinessError(res, result);

        return res.status(201).json({ exchange: result.data });
    } catch (error) {
        console.error("Create exchange failed:", error);
        return res.status(500).json({ message: "Unable to create exchange request." });
    }
};

// exchangeRoutes.js ka GET /sent route ise call karta hai; req.user se logged-in sender ki requests mangta hai.
export const getSentExchanges = async (req, res) => {
    try {
        const result = await getSentRequests(req.user);
        if (result.error) return sendBusinessError(res, result);

        return res.status(200).json({ requests: result.data });
    } catch (error) {
        console.error("Get sent exchanges failed:", error);
        return res.status(500).json({ message: "Unable to retrieve sent exchange requests." });
    }
};

// exchangeRoutes.js ka GET /received route ise call karta hai; req.user se logged-in receiver ki requests mangta hai.
export const getReceivedExchanges = async (req, res) => {
    try {
        const result = await getReceivedRequests(req.user);
        if (result.error) return sendBusinessError(res, result);

        return res.status(200).json({ requests: result.data });
    } catch (error) {
        console.error("Get received exchanges failed:", error);
        return res.status(500).json({ message: "Unable to retrieve received exchange requests." });
    }
};

// exchangeRoutes.js ka PATCH /:id/reject route ise call karta hai; req.user receiver aur req.params.id exchange ID hota hai.
export const rejectExchange = async (req, res) => {
    try {
        const result = await rejectExchangeRequest(req.user, req.params.id);
        if (result.error) return sendBusinessError(res, result);

        return res.status(200).json({ exchange: result.data });
    } catch (error) {
        console.error("Reject exchange failed:", error);
        return res.status(500).json({ message: "Unable to reject exchange request." });
    }
};

// exchangeRoutes.js ka PATCH /:id/accept route ise call karta hai; req.user receiver hota hai.
export const acceptExchange = async (req, res) => {
    try {
        const result = await acceptExchangeRequest(req.user, req.params.id);
        if (result.error) return sendBusinessError(res, result);

        return res.status(200).json({ exchange: result.data });
    } catch (error) {
        console.error("Accept exchange failed:", error);
        return res.status(500).json({ message: "Unable to accept exchange request." });
    }
};

// exchangeRoutes.js ka PATCH /:id/cancel route ise call karta hai; req.user sender aur req.params.id exchange ID hota hai.
export const cancelExchange = async (req, res) => {
    try {
        const result = await cancelPendingRequest(req.user, req.params.id);
        if (result.error) return sendBusinessError(res, result);

        return res.status(200).json({ exchange: result.data });
    } catch (error) {
        console.error("Cancel exchange failed:", error);
        return res.status(500).json({ message: "Unable to cancel exchange request." });
    }
};

// exchangeRoutes.js ka PATCH /:id/complete route participant ki apni completion confirmation submit karta hai.
export const completeExchange = async (req, res) => {
    try {
        const result = await confirmExchangeCompletion(req.user, req.params.id);
        if (result.error) return sendBusinessError(res, result);

        return res.status(200).json({
            exchange: result.data,
            status: result.data.status,
            senderConfirmed: result.data.senderConfirmed,
            receiverConfirmed: result.data.receiverConfirmed,
        });
    } catch (error) {
        console.error("Complete exchange failed:", error);
        return res.status(500).json({ message: "Unable to confirm exchange completion." });
    }
};
