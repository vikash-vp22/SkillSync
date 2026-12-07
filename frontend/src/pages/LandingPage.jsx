import { ArrowRight, BookOpen, Coins, MessageCircle, Palette, Search, Sparkles, Star } from "lucide-react";
import { Link } from "react-router-dom";
import Footer from "../components/Footer.jsx";
import Navbar from "../components/Navbar.jsx";

const steps = [
  {
    number: "01",
    icon: BookOpen,
    title: "Share what you know",
    description: "Add skills you can share and topics you want to learn.",
  },
  {
    number: "02",
    icon: Search,
    title: "Find your next exchange",
    description: "Explore peers who offer skills you are ready to learn.",
  },
  {
    number: "03",
    icon: Sparkles,
    title: "Learn together",
    description: "Connect, arrange a session, and share knowledge one exchange at a time.",
  },
];

const features = [
  {
    icon: ArrowRight,
    title: "Skill Exchange",
    description: "Request a one-way exchange and learn from a peer who shares that skill.",
  },
  {
    icon: Search,
    title: "Peer Skill Search",
    description: "Search students by the skills they offer and find a peer learning partner.",
  },
  {
    icon: Coins,
    title: "Credit System",
    description: "Use a simple credit balance to support fair, one-way learning exchanges.",
  },
  {
    icon: MessageCircle,
    title: "Real-time Chat",
    description: "Talk through the details of an exchange and keep the conversation in one place.",
  },
  {
    icon: MessageCircle,
    title: "Session Coordination",
    description: "Coordinate learning through chat and share an external meeting link or plan to meet in person.",
  },
  {
    icon: Star,
    title: "Reviews & Ratings",
    description: "Share feedback after an exchange and help others make informed choices.",
  },
];

// Landing page platform ka overview deti hai aur Navbar/footer ke through baaki routes se connect karti hai.
function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />

      <main>
        <section id="home" className="relative overflow-hidden">
          <div className="pointer-events-none absolute -right-36 -top-44 size-[34rem] rounded-full bg-emerald-100/60 blur-3xl" />
          <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-16 sm:px-8 sm:pb-24 sm:pt-20 lg:grid-cols-[1.02fr_0.98fr] lg:gap-10 lg:px-10 lg:pb-28 lg:pt-24">
            <div className="relative z-10 max-w-2xl">
              <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-3.5 py-2 text-sm font-medium text-emerald-800 shadow-sm">
                <Sparkles size={16} />
                Learn and share skills one exchange at a time
              </div>
              <h1 className="text-4xl font-bold leading-[1.1] tracking-tight text-slate-950 sm:text-5xl lg:text-6xl">
                Learn what you love.
                <span className="mt-1 block text-emerald-600">Share what you know.</span>
              </h1>
              <p className="mt-6 max-w-xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
                SkillSync brings college students together to learn from peers and share skills they know. Discover a skill partner and grow through one-to-one exchanges.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link to="/signup" className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-emerald-600/15 transition hover:bg-emerald-700">
                  Get started <ArrowRight size={17} />
                </Link>
                <Link to="/explore" className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-emerald-200 hover:text-emerald-700">
                  Explore skills
                </Link>
              </div>
              <div className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm text-slate-500">
                <span className="inline-flex items-center gap-2"><span className="size-2 rounded-full bg-emerald-500" /> Learn at your own pace</span>
                <span className="inline-flex items-center gap-2"><span className="size-2 rounded-full bg-emerald-500" /> Share knowledge fairly</span>
              </div>
            </div>

            {/* Ye sample cards kisi real user ya statistic ko represent nahi karte; sirf exchange ka idea dikhate hain. */}
            <div className="relative mx-auto w-full max-w-xl lg:ml-auto">
              <div className="absolute -left-7 top-14 hidden size-24 rounded-3xl border border-emerald-100 bg-emerald-50 sm:block" />
              <div className="absolute -bottom-8 -right-5 hidden size-28 rounded-full bg-teal-100/70 sm:block" />
              <div className="relative rounded-[2rem] border border-slate-200/80 bg-white p-5 shadow-2xl shadow-slate-900/10 sm:p-8">
                <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-5">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">A one-way learning exchange</p>
                    <h2 className="mt-1 text-lg font-bold text-slate-900">Share one skill at a time</h2>
                  </div>
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                    <ArrowRight size={21} />
                  </span>
                </div>

                <div className="relative mt-7 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                    <div className="flex items-center gap-3">
                      <span className="flex size-11 items-center justify-center rounded-full bg-sky-100 text-sm font-bold text-sky-700">A</span>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">A student ready to learn</p>
                        <p className="text-xs text-slate-500">Ready to explore</p>
                      </div>
                    </div>
                    <div className="mt-6 rounded-xl bg-white p-3.5 shadow-sm">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Wants to learn</p>
                      <div className="mt-2 flex items-center gap-2 text-sm font-semibold text-slate-800">
                        <span className="flex size-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600"><BookOpen size={16} /></span>
                        Web development
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-5">
                    <div className="flex items-center gap-3">
                      <span className="flex size-11 items-center justify-center rounded-full bg-violet-100 text-sm font-bold text-violet-700">M</span>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">A peer ready to share</p>
                        <p className="text-xs text-slate-500">Ready to share</p>
                      </div>
                    </div>
                    <div className="mt-6 rounded-xl bg-white p-3.5 shadow-sm">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Can share</p>
                      <div className="mt-2 flex items-center gap-2 text-sm font-semibold text-slate-800">
                        <span className="flex size-8 items-center justify-center rounded-lg bg-fuchsia-50 text-fuchsia-600"><Palette size={16} /></span>
                        Web development
                      </div>
                    </div>
                  </div>

                  <div className="absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-white bg-emerald-600 p-3 text-white shadow-lg sm:flex">
                    <ArrowRight size={19} />
                  </div>
                </div>

                <div className="mt-5 flex items-center gap-3 rounded-xl border border-slate-100 bg-white px-4 py-3">
                  <span className="flex size-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600"><Sparkles size={17} /></span>
                  <p className="text-sm text-slate-600">A shared goal. A practical way to grow.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="border-y border-slate-200/70 bg-white py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-emerald-700">How it works</p>
              <h2 className="mt-4 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">A simple path from curious to capable</h2>
              <p className="mt-4 text-base leading-7 text-slate-600">Bring a skill to share and a little curiosity. SkillSync helps you find where to begin.</p>
            </div>

            <div className="mt-14 grid gap-5 md:grid-cols-3">
              {steps.map((step) => {
                const StepIcon = step.icon;
                return (
                  <article key={step.number} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-7 transition hover:-translate-y-1 hover:border-emerald-200 hover:bg-white hover:shadow-xl hover:shadow-slate-900/5">
                    <div className="flex items-center justify-between">
                      <span className="flex size-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700"><StepIcon size={22} /></span>
                      <span className="text-sm font-bold tracking-widest text-slate-300">{step.number}</span>
                    </div>
                    <h3 className="mt-6 text-lg font-bold text-slate-900">{step.title}</h3>
                    <p className="mt-3 text-sm leading-6 text-slate-600">{step.description}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section id="features" className="bg-slate-50 py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div className="max-w-2xl">
                <p className="text-sm font-bold uppercase tracking-[0.18em] text-emerald-700">Everything to learn together</p>
                <h2 className="mt-4 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">A thoughtful space for skill sharing</h2>
              </div>
              <p className="max-w-md text-sm leading-6 text-slate-600">From finding the right person to wrapping up an exchange, keep your learning journey connected.</p>
            </div>

            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((feature) => {
                const FeatureIcon = feature.icon;
                return (
                  <article key={feature.title} className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm shadow-slate-900/[0.02] transition hover:-translate-y-1 hover:border-emerald-200 hover:shadow-xl hover:shadow-emerald-900/5 sm:p-7">
                    <span className="flex size-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 transition group-hover:bg-emerald-600 group-hover:text-white"><FeatureIcon size={22} /></span>
                    <h3 className="mt-5 text-lg font-bold text-slate-900">{feature.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-slate-600">{feature.description}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section className="px-5 pb-20 sm:px-8 sm:pb-24 lg:px-10">
          <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-emerald-700 px-7 py-12 text-white sm:px-12 sm:py-16 lg:px-16">
            <div className="pointer-events-none absolute -right-16 -top-32 size-80 rounded-full border-[48px] border-white/5" />
            <div className="relative flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
              <div className="max-w-2xl">
                <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-100">Your next skill starts with a conversation</p>
                <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">Ready to learn something new?</h2>
                <p className="mt-4 max-w-xl leading-7 text-emerald-50">Join a community built around sharing what you know and learning from one another.</p>
              </div>
              <Link to="/signup" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-emerald-800 shadow-lg transition hover:bg-emerald-50">
                Get started <ArrowRight size={17} />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

export default LandingPage;
