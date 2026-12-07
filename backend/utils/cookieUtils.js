// Is utility ko authController.js use karta hai, taaki refresh cookie set aur clear karne ke options ek jaise rahen.
const REFRESH_TOKEN_COOKIE = "refreshToken";
const SEVEN_DAYS_IN_MILLISECONDS = 7 * 24 * 60 * 60 * 1000;
// Cookie ki security settings signup/login aur logout ke response me reuse hoti hain.
const refreshTokenCookieOptions = () => ({
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
});

// authController.js ke signup, login aur refresh handlers ise call karte hain; token JS se read nahi ho sakta.
export const setRefreshTokenCookie = (
    res,
    refreshToken,
    maxAge = SEVEN_DAYS_IN_MILLISECONDS
) => {
    res.cookie(REFRESH_TOKEN_COOKIE, refreshToken, {
        ...refreshTokenCookieOptions(),
        maxAge,
    });
};

// authController.js ka logout handler ise call karta hai; wahi options cookie ko browser se remove karte hain.
export const clearRefreshTokenCookie = (res) => {
    res.clearCookie(REFRESH_TOKEN_COOKIE, refreshTokenCookieOptions());
};
