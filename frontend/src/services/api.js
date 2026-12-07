// Ye shared Axios instance frontend requests ko backend API se connect karta hai.
import axios from "axios";
import store from "../redux/store.js";
import { clearCredentials, setCredentials } from "../redux/authSlice.js";
import { isLogoutInProgress, refreshAccessToken } from "./authService.js";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL,
    withCredentials: true,
});

const publicAuthPaths = ["/auth/signup", "/auth/login", "/auth/logout", "/auth/refresh"];

// Har API request se pehle Redux ka Access Token protected endpoint ke header me lagate hain.
api.interceptors.request.use((config) => {
    // Signup, login, logout aur refresh public auth endpoints hain; inhe Bearer token nahi chahiye.
    if (!publicAuthPaths.includes(config.url)) {
        const accessToken = store.getState().auth.accessToken;

        if (accessToken) {
            config.headers.Authorization = `Bearer ${accessToken}`;
        }
    }

    return config;
});

const authPathsThatDoNotRefresh = ["/auth/signup", "/auth/login", "/auth/logout", "/auth/refresh"];

// Backend ka successful response caller ko waise hi wapas milta hai.
api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;

        // Auth endpoints ka 401 refresh trigger nahi karta; protected request sirf ek baar retry hoti hai.
        const requestPath = originalRequest?.url?.split("?")[0].replace(/\/$/, "");
        if (
            error.response?.status !== 401 ||
            !originalRequest ||
            originalRequest._retry ||
            authPathsThatDoNotRefresh.includes(requestPath)
        ) {
            return Promise.reject(error);
        }

        originalRequest._retry = true;

        const authState = store.getState().auth;
        if (!authState.user || !authState.accessToken) {
            return Promise.reject(error);
        }

        originalRequest.headers = originalRequest.headers || {};

        // Agar doosre request ne pehle hi token refresh kar liya ho, latest token se retry karte hain.
        const authorization = originalRequest.headers?.Authorization || "";
        const requestToken = authorization.startsWith("Bearer ")
            ? authorization.slice(7)
            : "";
        const currentToken = authState.accessToken;

        if (currentToken && currentToken !== requestToken) {
            originalRequest.headers.Authorization = `Bearer ${currentToken}`;
            return api(originalRequest);
        }

        try {
            // Refresh client HttpOnly cookie bhejta hai aur response me naya Access Token deta hai.
            const accessToken = await refreshAccessToken();

            if (isLogoutInProgress()) {
                throw new Error("Logout is in progress.");
            }

            const user = store.getState().auth.user;

            // Wahi user Redux me rakha rehta hai; sirf uska Access Token update hota hai.
            store.dispatch(setCredentials({ user, accessToken }));

            // Original method, URL aur body config me rehte hain; naya token laga kar wahi request dobara bhejte hain.
            originalRequest.headers.Authorization = `Bearer ${accessToken}`;
            return api(originalRequest);
        } catch (refreshError) {
            // Sirf backend ka 401 refresh session invalid batata hai; network ya 500 error par login state nahi mitate.
            if (refreshError.response?.status === 401 && !isLogoutInProgress()) {
                store.dispatch(clearCredentials());
            }

            return Promise.reject(refreshError);
        }
    }
);

export default api;
