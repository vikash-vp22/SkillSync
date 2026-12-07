import { Link } from "react-router-dom";
import { ArrowLeft, BookOpen, Compass } from "lucide-react";

// NotFoundPage unknown URL par clear 404 message aur home navigation dikhata hai.
function NotFoundPage() {
  return (
    <main className="flex min-h-screen flex-col bg-slate-50">
      <header className="border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-7xl items-center px-5 py-4 sm:px-8"><Link to="/" className="flex items-center gap-2.5 text-lg font-bold text-slate-900"><span className="flex size-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700"><BookOpen size={21} /></span>SkillSync</Link></div></header>
      <section className="flex flex-1 items-center justify-center px-5 py-16"><div className="max-w-xl text-center"><span className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700"><Compass size={29} /></span><p className="mt-7 text-sm font-bold uppercase tracking-[0.18em] text-emerald-700">Error 404</p><h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">This page is off the map.</h1><p className="mx-auto mt-4 max-w-md text-base leading-7 text-slate-500">The page you are looking for may have moved or does not exist. Let’s get you back to learning.</p><Link to="/" className="mt-8 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-700"><ArrowLeft size={17} /> Back to home</Link></div></section>
      <footer className="border-t border-slate-200 px-5 py-5 text-center text-xs text-slate-500">SkillSync · Learn together, one skill at a time.</footer>
    </main>
  );
}

export default NotFoundPage;
