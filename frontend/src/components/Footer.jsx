import { Link } from "react-router-dom";
import { BookOpen } from "lucide-react";

// Footer brand aur site ke useful links ko har page ke neeche dikhata hai.
function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-5 py-10 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-10">
        <div>
          <Link to="/" className="inline-flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900">
            <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <BookOpen size={19} />
            </span>
            SkillSync
          </Link>
          <p className="mt-3 max-w-sm text-sm leading-6 text-slate-500">Share what you know. Discover what you can learn.</p>
        </div>

        <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium text-slate-600">
          <Link to="/explore" className="transition hover:text-emerald-700">Explore skills</Link>
          <a href="#how-it-works" className="transition hover:text-emerald-700">How it works</a>
          <a href="#features" className="transition hover:text-emerald-700">Features</a>
          <Link to="/login" className="transition hover:text-emerald-700">Log in</Link>
        </nav>
      </div>
      <div className="border-t border-slate-100">
        <p className="mx-auto max-w-7xl px-5 py-5 text-xs text-slate-500 sm:px-8 lg:px-10">
          © {new Date().getFullYear()} SkillSync. All rights reserved.
        </p>
      </div>
    </footer>
  );
}

export default Footer;
