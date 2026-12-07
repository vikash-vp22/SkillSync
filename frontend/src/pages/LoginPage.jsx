import { useState } from "react";
import { useDispatch } from "react-redux";
import { Eye, EyeOff } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import AuthLayout from "../layouts/AuthLayout.jsx";
import api from "../services/api.js";
import { setCredentials } from "../redux/authSlice.js";

// Ye page login form chalata hai; successful response Redux me save karke dashboard par bhejta hai.
function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Backend email aur password leta hai; password ko bilkul waise hi bhejte hain jaise user ne type kiya.
  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isLoading) return;

    setErrorMessage("");

    if (!email.trim() || !password) {
      setErrorMessage("Email and password are required.");
      return;
    }

    setIsLoading(true);

    try {
      // api.js baseURL ke saath /auth/login jodkar login controller ko request bhejta hai.
      const response = await api.post("/auth/login", {
        email: email.trim(),
        password,
      });

      // Login API user aur Access Token dono deta hai; refresh token HttpOnly cookie me rehta hai.
      dispatch(setCredentials({
        user: response.data.user,
        accessToken: response.data.accessToken,
      }));

      navigate("/dashboard");
    } catch (error) {
      if (error.response?.data?.message) {
        setErrorMessage(error.response.data.message);
      } else {
        setErrorMessage("Unable to connect to the server. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div>
        <p className="text-sm font-semibold text-emerald-700">Welcome to SkillSync</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">Welcome Back</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">Log in to continue your learning journey.</p>

        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
          {/* Labels input se jure hain taaki form keyboard aur screen reader se bhi clear rahe. */}
          <div>
            <label htmlFor="login-email" className="mb-2 block text-sm font-semibold text-slate-700">Email address</label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="mb-2 block text-sm font-semibold text-slate-700">Password</label>
            <div className="relative">
              <input
                id="login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Enter your password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 pr-12 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-slate-500 hover:text-emerald-700 focus-visible:outline-2 focus-visible:outline-emerald-600"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {errorMessage && (
            <p role="alert" className="text-sm text-red-600">{errorMessage}</p>
          )}

          <button type="submit" disabled={isLoading} className="w-full rounded-xl bg-emerald-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-600/15 transition hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-70">
            {isLoading ? "Logging in..." : "Log in"}
          </button>
        </form>

        <p className="mt-7 text-center text-sm text-slate-600">
          Don&apos;t have an account? <Link to="/signup" className="font-semibold text-emerald-700 hover:text-emerald-800">Sign up</Link>
        </p>
      </div>
    </AuthLayout>
  );
}

export default LoginPage;
