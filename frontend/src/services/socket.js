import { io } from "socket.io-client";
import store from "../redux/store.js";
import { clearCredentials, setCredentials } from "../redux/authSlice.js";
import { isLogoutInProgress, refreshAccessToken } from "./authService.js";

// Relative /api production me current origin use karta hai; local absolute URL backend origin deta hai.
const apiBaseUrl = import.meta.env.VITE_API_URL;
const socketServerUrl = apiBaseUrl.startsWith("/")
  ? window.location.origin
  : new URL(apiBaseUrl).origin;
let socket = null;
let unsubscribeAuth = null;
let socketOwners = 0;
let shutdownTimer = null;
let isRefreshingToken = false;

// JWT payload ka exp sirf expiry samajhne ke liye read hota hai; token verify backend hi karta hai.
function getTokenExpiry(accessToken) {
  try {
    const tokenPayload = accessToken.split(".")[1];
    let base64Payload = tokenPayload.replace(/-/g, "+").replace(/_/g, "/");
    while (base64Payload.length % 4) base64Payload += "=";
    const payload = JSON.parse(atob(base64Payload));
    return payload.exp ? payload.exp * 1000 : 0;
  } catch {
    return 0;
  }
}

// Existing socket ko latest Redux Access Token se connect karta hai.
function connectWithToken(accessToken) {
  if (!socket || !accessToken || isLogoutInProgress()) return;

  if (socket.auth.token !== accessToken) {
    socket.auth = { token: accessToken };
    if (socket.connected) socket.disconnect();
  }

  if (!socket.connected) socket.connect();
}

// Redux token Axios interceptor se refresh hua ho to socket ko bhi usi token par reconnect karte hain.
function handleAuthStateChange() {
  if (!socket) return;

  const authState = store.getState().auth;
  if (!authState.user || !authState.accessToken || isLogoutInProgress()) {
    socket.disconnect();
    return;
  }

  if (socket.auth.token !== authState.accessToken) {
    connectWithToken(authState.accessToken);
  }
}

// Backend ka exact Unauthorized error aaye tabhi, aur token sach me expire ho tabhi refresh karte hain.
async function refreshExpiredToken() {
  if (!socket || isRefreshingToken || isLogoutInProgress()) return;

  const authState = store.getState().auth;
  if (!authState.user || !authState.accessToken) return;

  const socketToken = socket.auth.token;
  if (authState.accessToken !== socketToken) {
    connectWithToken(authState.accessToken);
    return;
  }
  const tokenExpiry = getTokenExpiry(socketToken);
  if (!tokenExpiry || tokenExpiry > Date.now()) return;

  isRefreshingToken = true;
  try {
    const newAccessToken = await refreshAccessToken();
    if (isLogoutInProgress()) return;

    const latestAuth = store.getState().auth;
    if (!latestAuth.user || !latestAuth.accessToken) return;

    // Axios ne beech me token badla ho to latest Redux token rakhenge; warna refresh result save hoga.
    const tokenToUse = latestAuth.accessToken === socketToken
      ? newAccessToken
      : latestAuth.accessToken;
    if (tokenToUse !== latestAuth.accessToken) {
      store.dispatch(setCredentials({ user: latestAuth.user, accessToken: tokenToUse }));
    } else if (socket.auth.token !== tokenToUse) {
      connectWithToken(tokenToUse);
    }
  } catch (error) {
    // Invalid refresh cookie par existing auth behavior ki tarah credentials clear hote hain.
    if (error.response?.status === 401 && !isLogoutInProgress()) {
      store.dispatch(clearCredentials());
    }
  } finally {
    isRefreshingToken = false;
  }
}

// Handshake aur chat event ke Unauthorized errors backend se token expiry par aa sakte hain.
function handleSocketAuthError(error) {
  if (error.message === "Unauthorized.") refreshExpiredToken();
}

// Server expiry timer socket disconnect karta hai; local token exp check karke refresh ka try karte hain.
function handleSocketDisconnect(reason) {
  const tokenExpiry = getTokenExpiry(socket?.auth?.token || "");
  if (reason === "io server disconnect" && tokenExpiry && tokenExpiry <= Date.now()) {
    refreshExpiredToken();
  }
}

// Ek hi authenticated socket instance create hota hai, jise layout aur chat page dono reuse karte hain.
function createSocket() {
  const authState = store.getState().auth;
  if (!authState.user || !authState.accessToken) return null;

  socket = io(socketServerUrl, {
    autoConnect: false,
    auth: { token: authState.accessToken },
  });
  socket.on("connect_error", handleSocketAuthError);
  socket.on("chatError", handleSocketAuthError);
  socket.on("disconnect", handleSocketDisconnect);
  return socket;
}

// ChatPage is shared instance ko listeners ke liye leta hai; ye function connection start nahi karta.
export function getSocket() {
  return socket || createSocket();
}

// Temporary network failure ke baad ChatPage user ke click par current Redux token se reconnect kar sakta hai.
export function reconnectSocket() {
  const authState = store.getState().auth;
  if (!authState.user || !authState.accessToken || isLogoutInProgress()) return;
  connectWithToken(authState.accessToken);
}

// DashboardLayout socket start karta hai aur auth token changes ko sunta hai.
export function startSocket() {
  if (shutdownTimer) {
    clearTimeout(shutdownTimer);
    shutdownTimer = null;
  }
  socketOwners += 1;

  const sharedSocket = getSocket();
  if (!sharedSocket) return null;
  if (!unsubscribeAuth) unsubscribeAuth = store.subscribe(handleAuthStateChange);

  const authState = store.getState().auth;
  connectWithToken(authState.accessToken);
  return sharedSocket;
}

// DashboardLayout unmount par connection band hota hai; chhota delay StrictMode duplicate connect ko rokta hai.
export function stopSocket() {
  socketOwners = Math.max(0, socketOwners - 1);
  shutdownTimer = setTimeout(() => {
    shutdownTimer = null;
    if (socketOwners > 0) return;

    if (unsubscribeAuth) {
      unsubscribeAuth();
      unsubscribeAuth = null;
    }
    if (socket) socket.disconnect();
  }, 0);
}
