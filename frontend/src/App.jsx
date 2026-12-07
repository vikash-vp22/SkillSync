import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { Route, Routes } from "react-router-dom";
import { clearCredentials, setCredentials } from "./redux/authSlice.js";
import { restoreSession } from "./services/authService.js";
import LandingPage from "./pages/LandingPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import SignupPage from "./pages/SignupPage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import ExplorePage from "./pages/ExplorePage.jsx";
import ExchangesPage from "./pages/ExchangesPage.jsx";
import ChatPage from "./pages/ChatPage.jsx";
import CreditsPage from "./pages/CreditsPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import DashboardLayout from "./layouts/DashboardLayout.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";

// Routes URL ko page components aur shared dashboard layout se jodte hain.
function App() {
  const dispatch = useDispatch();
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    let isMounted = true;

    // Browser reload par Redux memory reset hoti hai, isliye cookie se session dobara check karte hain.
    restoreSession()
      .then(({ user, accessToken }) => {
        if (isMounted) {
          // Backend ka safe profile aur naya token existing Redux action se save hote hain.
          dispatch(setCredentials({ user, accessToken }));
        }
      })
      .catch((error) => {
        // Invalid/expired session par auth clear hota hai; temporary network ya server error par clear nahi karte.
        if (isMounted && (error.response?.status === 401 || error.response?.status === 404)) {
          dispatch(clearCredentials());
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsInitializing(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [dispatch]);

  // Routes tab render hote hain jab refresh/profile check finish ho, taaki ProtectedRoute jaldi redirect na kare.
  if (isInitializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600" role="status">
        Restoring your session...
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      {/* Ye shared layout sidebar aur header ko app ke andar ke pages par dikhata hai. */}
      <Route element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/explore" element={<ExplorePage />} />
        <Route path="/exchanges" element={<ExchangesPage />} />
        <Route path="/chat" element={<ChatPage />} />
        <Route path="/credits" element={<CreditsPage />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default App;
