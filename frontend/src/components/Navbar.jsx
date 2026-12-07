import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { Link, useLocation } from "react-router-dom";
import { BookOpen, Menu, X } from "lucide-react";

const pageLinks = [
  { label: "Home", href: "#home" },
  { label: "About", href: "#features" },
  { label: "How It Works", href: "#how-it-works" },
];

// Navbar page ke sections aur existing React Router pages ke beech navigation deta hai.
function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const isLoggedIn = useSelector((state) => Boolean(state.auth.user && state.auth.accessToken));
  const location = useLocation();

  const closeMenu = () => setMenuOpen(false);

  // Landing page khulne ya section hash badalne par usi section tak scroll karte hain.
  useEffect(() => {
    if (!location.hash) return;
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, [location.hash, location.key]);

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-5 sm:px-8 lg:px-10">
        <Link to="/" onClick={closeMenu} className="flex items-center gap-2.5 text-slate-900">
          <span className="flex size-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
            <BookOpen size={21} strokeWidth={2.3} />
          </span>
          <span className="text-xl font-bold tracking-tight">SkillSync</span>
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-9 md:flex">
          {pageLinks.map((link) => (
            <Link key={link.href} to={`/${link.href}`} className="text-sm font-medium text-slate-600 transition hover:text-emerald-700">
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <Link to={isLoggedIn ? "/dashboard" : "/login"} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-emerald-50 hover:text-emerald-700">
            {isLoggedIn ? "Dashboard" : "Log in"}
          </Link>
          {!isLoggedIn && <Link to="/signup" className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700">Get started</Link>}
        </div>

        <button
          type="button"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMenuOpen(!menuOpen)}
          className="flex size-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 md:hidden"
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {menuOpen && (
        <nav id="mobile-navigation" aria-label="Mobile navigation" className="border-t border-slate-200 bg-white px-5 py-4 md:hidden">
          <div className="mx-auto flex max-w-7xl flex-col gap-1">
            {pageLinks.map((link) => (
              <Link key={link.href} to={`/${link.href}`} onClick={closeMenu} className="rounded-lg px-3 py-3 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-700">
                {link.label}
              </Link>
            ))}
            <div className={`mt-2 grid ${isLoggedIn ? "grid-cols-1" : "grid-cols-2"} gap-3 border-t border-slate-100 pt-4`}>
              <Link to={isLoggedIn ? "/dashboard" : "/login"} onClick={closeMenu} className="rounded-xl border border-slate-200 px-4 py-3 text-center text-sm font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700">{isLoggedIn ? "Dashboard" : "Log in"}</Link>
              {!isLoggedIn && <Link to="/signup" onClick={closeMenu} className="rounded-xl bg-emerald-600 px-4 py-3 text-center text-sm font-semibold text-white">Get started</Link>}
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}

export default Navbar;
