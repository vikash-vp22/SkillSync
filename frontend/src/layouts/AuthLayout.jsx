import { ArrowRight, BookOpen, CheckCircle2, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";

// Login aur signup dono isi layout ko use karke same branding aur responsive split screen dikhate hain.
function AuthLayout({ children }) {
  return (
    <main className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-2">
      <section className="relative overflow-hidden bg-emerald-700 px-6 py-9 text-white sm:px-10 sm:py-12 lg:flex lg:min-h-screen lg:flex-col lg:justify-between lg:px-14 lg:py-12 xl:px-20">
        <div className="pointer-events-none absolute -right-32 -top-36 size-96 rounded-full bg-emerald-500/30 blur-3xl" />

        <Link to="/" className="relative inline-flex w-fit items-center gap-2.5 rounded-lg text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
          <span className="flex size-10 items-center justify-center rounded-xl bg-white/15">
            <BookOpen size={21} />
          </span>
          <span className="text-xl font-bold tracking-tight">SkillSync</span>
        </Link>

        <div className="relative mx-auto mt-10 w-full max-w-xl lg:my-12">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-emerald-50">
            <Sparkles size={15} /> Grow by sharing what you know
          </div>
          <h1 className="mt-6 max-w-lg text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
            Your next skill is closer than you think.
          </h1>
          <p className="mt-4 max-w-lg text-sm leading-6 text-emerald-50 sm:text-base sm:leading-7">
            Meet fellow students who share skills you want to learn, and share what you know in separate skill exchanges.
          </p>

          {/* Ye simple cards ek learner aur teacher ke one-way skill exchange ka idea dikhate hain. */}
          <div className="mt-8 rounded-3xl border border-white/15 bg-white/10 p-4 shadow-xl shadow-emerald-950/10 backdrop-blur sm:p-5">
            <div className="mb-4 flex items-center justify-between gap-2">
              <p className="text-sm font-semibold">One-to-one learning</p>
              <span className="rounded-full bg-emerald-300/20 px-2.5 py-1 text-[11px] font-semibold text-emerald-50">Skill exchange</span>
            </div>
            <div className="grid grid-cols-[minmax(0,1fr)_40px_minmax(0,1fr)] items-center gap-2 sm:gap-3">
              <div className="min-w-0 rounded-2xl bg-white p-3.5 text-slate-900 sm:p-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Student wants to learn</p>
                <p className="mt-2 truncate text-sm font-bold sm:text-base">React basics</p>
                <p className="mt-1 text-xs text-slate-500">A new skill to explore</p>
              </div>
              <span className="flex size-10 items-center justify-center rounded-full bg-emerald-300 text-emerald-950">
                <ArrowRight size={19} />
              </span>
              <div className="min-w-0 rounded-2xl bg-emerald-100 p-3.5 text-slate-900 sm:p-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-800/70">Peer offers</p>
                <p className="mt-2 truncate text-sm font-bold sm:text-base">React basics</p>
                <p className="mt-1 text-xs text-slate-600">Knowledge to share</p>
              </div>
            </div>
          </div>

          <p className="mt-5 flex items-center gap-2 text-xs text-emerald-100 sm:text-sm">
            <CheckCircle2 size={16} /> Learn at your pace. Share with purpose.
          </p>
        </div>

        <p className="relative hidden text-xs text-emerald-100/80 lg:block">SkillSync · Learn together, one skill at a time.</p>
      </section>

      <section className="flex items-center justify-center px-5 py-12 sm:px-8 lg:min-h-screen lg:px-12 lg:py-16">
        <div className="w-full max-w-md">{children}</div>
      </section>
    </main>
  );
}

export default AuthLayout;
