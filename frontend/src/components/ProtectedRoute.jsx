import { useSelector } from "react-redux";
import { Navigate } from "react-router-dom";

// Ye component Redux auth state check karta hai; App.jsx ise private routes ko protect karne ke liye call karta hai.
function ProtectedRoute({ children }) {
  // useSelector store se sirf current user aur Access Token read karta hai; state yahan change nahi hoti.
  const { user, accessToken } = useSelector((state) => state.auth);

  // Dono values me se koi missing ho toh user ko login page par bhejte hain.
  if (!user || !accessToken) {
    return <Navigate to="/login" replace />;
  }

  // Login state maujood hai, isliye App.jsx se mila page ya layout render hota hai.
  return children;
}

export default ProtectedRoute;
