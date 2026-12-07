// Is file me Redux store banta hai aur main.jsx se React app ko diya jata hai.
import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./authSlice.js";

// auth key ke neeche authentication state aur uske reducers register hote hain.
const store = configureStore({
    reducer: {
        auth: authReducer,
    },
});

export default store;
