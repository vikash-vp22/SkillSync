import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { NavLink, Outlet, Link, useNavigate } from "react-router-dom";
import { ArrowRight, BookOpen, LayoutDashboard, UserRound, Compass, Repeat2, Coins, MessageCircle, Menu, Search, X } from "lucide-react";
import api from "../services/api.js";
import { beginLogout, endLogout } from "../services/authService.js";
import { clearCredentials } from "../redux/authSlice.js";
import { startSocket, stopSocket } from "../services/socket.js";

const navigation = [
  { label: "Dashboard", to: "/dashboard", icon: LayoutDashboard },
  { label: "Profile", to: "/profile", icon: UserRound },
  { label: "Explore", to: "/explore", icon: Compass },
  { label: "Exchanges", to: "/exchanges", icon: Repeat2 },
  { label: "Credits", to: "/credits", icon: Coins },
  { label: "Messages", to: "/chat", icon: MessageCircle },
];

const landingLinks = [
  { label: "Home", to: "/#home" },
  { label: "About", to: "/#features" },
  { label: "How It Works", to: "/#how-it-works" },
];

// DashboardLayout har app page ke liye shared sidebar aur mobile header deta hai; App.jsx ise routes par wrap karta hai.
function DashboardLayout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchSkill, setSearchSkill] = useState("");
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  // Ye shared layout protected pages ke liye ek socket connection chalata hai; page badalne par connection bana rehta hai.
  useEffect(() => {
    startSocket();
    return stopSocket;
  }, []);

  const closeMenu = () => setMenuOpen(false);
  const linkClass = ({ isActive }) => `flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold transition ${isActive ? "bg-emerald-50 text-emerald-800" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`;

  // Header search trim karke actual skill ko URL parameter me bhejta hai.
  const handleSkillSearch = (event) => {
    event.preventDefault();
    const skill = searchSkill.trim();
    if (!skill) return;

    const searchParams = new URLSearchParams({ skill });
    navigate(`/explore?${searchParams.toString()}`, { state: { searchAt: Date.now() } });
  };

  // Logout button click par backend session revoke hota hai; success ke baad Redux credentials clear hote hain.
  const handleLogout = async () => {
    if (isLoggingOut) return;

    setIsLoggingOut(true);
    setLogoutError("");

    try {
      // Pehle running refresh ko rok kar settle karte hain, taaki woh logout ke baad auth wapas na laaye.
      await beginLogout();

      // withCredentials ki wajah se browser HttpOnly refresh cookie backend ko bhejta hai.
      await api.post("/auth/logout");

      // Backend success response ke baad hi Redux se user aur Access Token remove karte hain.
      dispatch(clearCredentials());
      closeMenu();
    } catch (error) {
      // Backend/network error par logout success nahi dikhate, aur user retry kar sakta hai.
      if (error.response?.data?.message) {
        setLogoutError(error.response.data.message);
      } else {
        setLogoutError("Unable to log out. Please try again.");
      }
    } finally {
      endLogout();
      setIsLoggingOut(false);
    }
  };

  const sidebar = (
    <>
      <Link to="/" onClick={closeMenu} className="flex items-center gap-3 px-2 py-2 text-slate-900">
        <span className="flex size-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700"><BookOpen size={21} /></span>
        <span className="text-lg font-bold tracking-tight">SkillSync</span>
      </Link>
      <p className="mb-2 mt-10 px-3 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">Workspace</p>
      <nav aria-label="Dashboard navigation" className="space-y-1">
        {navigation.map(({ label, to, icon: Icon }) => (
          <NavLink key={to} to={to} onClick={closeMenu} className={linkClass}>
            <Icon size={18} strokeWidth={1.9} />{label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto rounded-2xl bg-emerald-50 p-4">
        <p className="text-sm font-semibold text-emerald-950">Keep learning, one skill at a time.</p>
        <p className="mt-1 text-xs leading-5 text-emerald-800/80">Set up your profile to be ready for skill exchanges.</p>
        <Link to="/profile" onClick={closeMenu} className="mt-3 inline-flex text-xs font-bold text-emerald-800 hover:text-emerald-950">View profile <span aria-hidden="true" className="ml-1">→</span></Link>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white p-5 lg:flex">{sidebar}</aside>
      {menuOpen && <button type="button" aria-label="Close sidebar overlay" onClick={closeMenu} className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden" />}
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-200 bg-white p-5 transition-transform lg:hidden ${menuOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="mb-5 flex items-center justify-between"><Link to="/" onClick={closeMenu} className="flex items-center gap-3 font-bold"><span className="flex size-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700"><BookOpen size={21} /></span>SkillSync</Link><button type="button" onClick={closeMenu} aria-label="Close menu" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={20} /></button></div>
        {sidebar}
      </aside>
      <div className="min-h-screen lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b border-slate-200 bg-white/90 px-3 backdrop-blur sm:gap-3 sm:px-7 lg:px-6 xl:px-10">
          <button type="button" onClick={() => setMenuOpen(true)} aria-label="Open navigation menu" className="rounded-xl border border-slate-200 p-2 text-slate-700 lg:hidden"><Menu size={20} /></button>
          <form onSubmit={handleSkillSearch} role="search" className="flex min-w-0 max-w-md flex-[1_1_12rem] items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2.5 focus-within:border-emerald-500 focus-within:ring-4 focus-within:ring-emerald-100 sm:px-3">
            <Search size={18} aria-hidden="true" className="shrink-0 text-slate-400" />
            <input type="search" value={searchSkill} onChange={(event) => setSearchSkill(event.target.value)} maxLength={50} placeholder="Search skills (React, Java, Python...)" aria-label="Search skills" className="min-h-11 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400" />
            <button type="submit" disabled={!searchSkill.trim()} aria-label="Submit skill search" className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300"><ArrowRight size={17} /></button>
          </form>
          <nav aria-label="Landing page navigation" className="hidden shrink-0 items-center gap-1 lg:flex xl:gap-2">
            {landingLinks.map(({ label, to }) => <Link key={to} to={to} className="rounded-lg px-2 py-2 text-xs font-semibold text-slate-600 transition hover:bg-emerald-50 hover:text-emerald-700 xl:px-2.5 xl:text-sm">{label}</Link>)}
          </nav>
          <details className="relative shrink-0 lg:hidden">
            <summary className="min-h-10 cursor-pointer list-none rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-600 transition hover:bg-emerald-50 hover:text-emerald-700">Links</summary>
            <nav aria-label="Landing page navigation" className="absolute right-0 top-full z-30 mt-2 min-w-40 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
              {landingLinks.map(({ label, to }) => <Link key={to} to={to} className="block rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-emerald-50 hover:text-emerald-700">{label}</Link>)}
            </nav>
          </details>
          <Link to="/profile" className="flex items-center gap-2 rounded-full border border-slate-200 py-1.5 pl-1.5 pr-3 text-sm font-semibold text-slate-700 hover:border-emerald-200 hover:bg-emerald-50">
            <span className="flex size-8 items-center justify-center rounded-full bg-emerald-100 text-emerald-800"><UserRound size={16} /></span><span className="hidden sm:inline">Your profile</span>
          </Link>
        </header>
        <main className="mx-auto w-full max-w-7xl px-4 py-7 sm:px-7 sm:py-9 lg:px-10"><Outlet context={{ handleLogout, isLoggingOut, logoutError }} /></main>
      </div>
    </div>
  );
}

export default DashboardLayout;
