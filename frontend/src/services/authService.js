import axios from "axios";

// Refresh ke liye alag Axios client api.js ke response interceptor ka circular import aur loop rokta hai.
const authApi = axios.create({
    baseURL: import.meta.env.VITE_API_URL,
    withCredentials: true,
});

let refreshPromise = null;
let restorePromise = null;
let logoutInProgress = false;

// Backend refresh cookie verify karke naya Access Token deta hai; shared promise parallel refresh calls ko rokta hai.
export const refreshAccessToken = () => {
    if (logoutInProgress) {
        return Promise.reject(new Error("Logout is in progress."));
    }

    if (!refreshPromise) {
        refreshPromise = authApi.post("/auth/refresh")
            .then((response) => {
                const accessToken = response.data?.accessToken;

                if (!accessToken) {
                    throw new Error("Refresh response did not include an access token.");
                }

                return accessToken;
            })
            .finally(() => {
                refreshPromise = null;
            });
    }

    return refreshPromise;
};

// App.jsx ise startup par call karta hai; ek shared promise StrictMode ki duplicate restore calls ko rokta hai.
export const restoreSession = () => {
    if (!restorePromise) {
        restorePromise = refreshAccessToken()
            .then(async (accessToken) => {
                // Alag authApi use hota hai taaki api.js ka Request Interceptor is naye token ko overwrite na kare.
                const profileResponse = await authApi.get("/users/profile", {
                    headers: { Authorization: `Bearer ${accessToken}` },
                });
                const user = profileResponse.data?.user;

                if (!user) {
                    throw new Error("Profile response did not include a user.");
                }

                return { user, accessToken };
            })
            .finally(() => {
                restorePromise = null;
            });
    }

    return restorePromise;
};

// Logout shuru hote hi naye refresh rokta hai aur pehle se chal raha refresh settle hone ka wait karta hai.
export const beginLogout = async () => {
    logoutInProgress = true;

    if (refreshPromise) {
        await Promise.allSettled([refreshPromise]);
    }
};

// Response Interceptor isse check karta hai taaki logout ke dauran token Redux me wapas na aaye.
export const isLogoutInProgress = () => logoutInProgress;

// Logout request fail ho toh refresh attempts ko phir se allow karte hain.
export const endLogout = () => {
    logoutInProgress = false;
};
