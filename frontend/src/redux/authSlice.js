// Is slice Redux me logged-in user aur Access Token ka frontend state rakhta hai.
import { createSlice } from "@reduxjs/toolkit";

const initialState = {
    user: null,
    accessToken: null,
};

const authSlice = createSlice({
    name: "auth",
    initialState,
    reducers: {
        // Login flow me dispatch hone par user aur token Redux state me save hote hain.
        setCredentials: (state, action) => {
            state.user = action.payload.user;
            state.accessToken = action.payload.accessToken;
        },
        // Logout flow me dispatch hone par authentication state clear hota hai.
        clearCredentials: (state) => {
            state.user = null;
            state.accessToken = null;
        },
    },
});

// Components actions dispatch karenge aur store.js reducer ko register karta hai.
export const { setCredentials, clearCredentials } = authSlice.actions;
export default authSlice.reducer;
