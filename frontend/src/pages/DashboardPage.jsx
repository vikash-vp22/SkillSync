import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, BookOpen, Coins, Compass, Repeat2, RefreshCw, Sparkles, UsersRound } from "lucide-react";
import EmptyState from "../components/EmptyState.jsx";
import ExchangeCard from "../components/ExchangeCard.jsx";
import SkillTag from "../components/SkillTag.jsx";
import api from "../services/api.js";
import store from "../redux/store.js";
import { setCredentials } from "../redux/authSlice.js";
import { isLogoutInProgress } from "../services/authService.js";

const quickActions = [
  { label: "Complete your profile", description: "Add your skills and learning goals.", to: "/profile", icon: BookOpen },
  { label: "Explore skills", description: "Find peers who share a skill you want to learn.", to: "/explore", icon: Compass },
  { label: "View exchanges", description: "Keep track of your requests.", to: "/exchanges", icon: Repeat2 },
];

// Ye page backend se dashboard data load karta hai aur logged-in student ki activity dikhata hai.
function DashboardPage() {
  const authUser = useSelector((state) => state.auth.user);
  const userId = authUser?.id || authUser?._id;
  const credits = authUser?.credits;
  const [balanceUserId, setBalanceUserId] = useState(null);
  const balanceLoaded = balanceUserId !== null && String(balanceUserId) === String(userId);
  const [skillsOffered, setSkillsOffered] = useState(null);
  const [skillsWanted, setSkillsWanted] = useState(null);
  const [sentRequests, setSentRequests] = useState(null);
  const [receivedRequests, setReceivedRequests] = useState(null);
  const [apiErrors, setApiErrors] = useState({ balance: "", skills: "", sent: "", received: "" });
  const [isLoading, setIsLoading] = useState(true);
  const [retryCount, setRetryCount] = useState(0);
  const [exchangeRefreshCount, setExchangeRefreshCount] = useState(0);
  const [isRefreshingExchanges, setIsRefreshingExchanges] = useState(false);
  const [exchangeActionMessage, setExchangeActionMessage] = useState("");
  const navigate = useNavigate();

  // Balance aur skills alag load hote hain, taaki exchange refresh in requests ko dobara na chalaye.
  useEffect(() => {
    let isActive = true;
    setIsLoading(true);
    setApiErrors((current) => ({ ...current, balance: "", skills: "" }));

    // Backend ka latest balance Redux user me merge hota hai; current token hamesha Redux se dobara read hota hai.
    async function getBalance() {
      try {
        const response = await api.get("/credits/balance");
        if (!Number.isFinite(response.data.credits)) throw new Error("Balance response was invalid.");
        const latestAuth = store.getState().auth;
        const latestUserId = latestAuth.user?.id || latestAuth.user?._id;

        if (isActive && !isLogoutInProgress() && latestAuth.user && String(latestUserId) === String(userId)) {
          store.dispatch(setCredentials({
            user: { ...latestAuth.user, credits: response.data.credits },
            accessToken: latestAuth.accessToken,
          }));
          setBalanceUserId(String(userId));
        }
      } catch (error) {
        if (isActive) {
          setBalanceUserId(null);
          setApiErrors((current) => ({ ...current, balance: error.response?.data?.message || "Credit balance load nahi ho saka." }));
        }
      }
    }

    // Skills API dono embedded arrays deta hai; response na aaye toh pehle se loaded data ko nahi hatate.
    async function getSkills() {
      try {
        const response = await api.get("/skills");
        if (isActive) {
          setSkillsOffered(response.data.skillsOffered);
          setSkillsWanted(response.data.skillsWanted);
        }
      } catch (error) {
        if (isActive) setApiErrors((current) => ({ ...current, skills: error.response?.data?.message || "Skills load nahi ho saki." }));
      }
    }

    Promise.all([getBalance(), getSkills()]).finally(() => {
      if (isActive) setIsLoading(false);
    });

    return () => {
      isActive = false;
    };
  }, [retryCount, userId]);

  // Sent aur received requests alag fetch hote hain; fail hone par pehle se mila data bana rehta hai.
  useEffect(() => {
    let isActive = true;
    setIsRefreshingExchanges(true);
    setApiErrors((current) => ({ ...current, sent: "", received: "" }));

    async function getSentExchanges() {
      try {
        const response = await api.get("/exchanges/sent");
        if (isActive) setSentRequests(response.data.requests);
      } catch (error) {
        if (isActive) setApiErrors((current) => ({ ...current, sent: error.response?.data?.message || "Sent requests load nahi ho sake." }));
      }
    }

    // GET /exchanges/received se is student ke learner/receiver requests milte hain.
    async function getReceivedExchanges() {
      try {
        const response = await api.get("/exchanges/received");
        if (isActive) setReceivedRequests(response.data.requests);
      } catch (error) {
        if (isActive) setApiErrors((current) => ({ ...current, received: error.response?.data?.message || "Received requests load nahi ho sake." }));
      }
    }

    Promise.all([getSentExchanges(), getReceivedExchanges()]).finally(() => {
      if (isActive) setIsRefreshingExchanges(false);
    });

    return () => {
      isActive = false;
    };
  }, [retryCount, exchangeRefreshCount]);

  // PATCH response ko list me turant dikhate hain; populated peer profile ko response overwrite nahi karta.
  const updateExchangeLists = (updatedExchange) => {
    const updateList = (requests) => (requests || []).map((exchange) => {
      const exchangeId = exchange._id || exchange.id;
      const updatedId = updatedExchange._id || updatedExchange.id;
      if (String(exchangeId) !== String(updatedId)) return exchange;
      return { ...exchange, ...updatedExchange, sender: exchange.sender, receiver: exchange.receiver };
    });
    setSentRequests(updateList);
    setReceivedRequests(updateList);
  };

  // Credit APIs balance khud update karte hain; yahan latest value ko existing Redux user me merge karte hain.
  const refreshCredits = async () => {
    try {
      const response = await api.get("/credits/balance");
      if (!Number.isFinite(response.data.credits)) {
        setApiErrors((current) => ({ ...current, balance: "Credit balance response invalid hai. Retry dashboard data karein." }));
        return false;
      }
      const latestAuth = store.getState().auth;
      const latestUserId = latestAuth.user?.id || latestAuth.user?._id;
      if (!latestAuth.user || isLogoutInProgress() || String(latestUserId) !== String(userId)) return true;
      store.dispatch(setCredentials({
        user: { ...latestAuth.user, credits: response.data.credits },
        accessToken: latestAuth.accessToken,
      }));
      setBalanceUserId(String(userId));
      setApiErrors((current) => ({ ...current, balance: "" }));
      return true;
    } catch {
      setApiErrors((current) => ({ ...current, balance: "Credit balance refresh nahi hua. Retry dashboard data karein." }));
      return false;
    }
  };

  // Har action backend permission check karta hai; success ke baad exchange lists dobara load hoti hain.
  const acceptExchange = async (exchangeId) => {
    try {
      const response = await api.patch("/exchanges/" + exchangeId + "/accept");
      updateExchangeLists(response.data.exchange);
      setExchangeActionMessage("Request accepted. The learner's credit was reserved by the backend.");
      setExchangeRefreshCount((count) => count + 1);
      return { success: true };
    } catch (error) {
      return { success: false, message: error.response?.data?.message || "Request accept nahi ho saki." };
    }
  };

  const rejectExchange = async (exchangeId) => {
    try {
      const response = await api.patch("/exchanges/" + exchangeId + "/reject");
      updateExchangeLists(response.data.exchange);
      setExchangeActionMessage("Exchange request rejected.");
      setExchangeRefreshCount((count) => count + 1);
      return { success: true };
    } catch (error) {
      return { success: false, message: error.response?.data?.message || "Request reject nahi ho saki." };
    }
  };

  const cancelExchange = async (exchangeId) => {
    const previousRequest = (sentRequests || []).find((exchange) => String(exchange._id || exchange.id) === String(exchangeId));
    try {
      const response = await api.patch("/exchanges/" + exchangeId + "/cancel");
      updateExchangeLists(response.data.exchange);
      setExchangeActionMessage("Exchange request cancelled. Any required refund was handled by the backend.");
      setExchangeRefreshCount((count) => count + 1);
      if (previousRequest?.status === "accepted") await refreshCredits();
      return { success: true };
    } catch (error) {
      return { success: false, message: error.response?.data?.message || "Request cancel nahi ho saki." };
    }
  };

  const completeExchange = async (exchangeId) => {
    try {
      const response = await api.patch("/exchanges/" + exchangeId + "/complete");
      updateExchangeLists(response.data.exchange);
      setExchangeActionMessage(response.data.status === "completed"
        ? "Dono students ne confirm kiya; exchange complete hua."
        : "Aapki confirmation save hui; ab dusre student ki confirmation ka wait hai.");
      setExchangeRefreshCount((count) => count + 1);
      if (response.data.status === "completed" && String(response.data.exchange.receiver) === String(userId)) {
        await refreshCredits();
      }
      return { success: true };
    } catch (error) {
      return { success: false, message: error.response?.data?.message || "Confirmation save nahi ho saki." };
    }
  };

  // Dono request lists ko jod kar duplicate IDs hataate hain; active ka matlab accepted request hai.
  const exchangeItems = [];
  for (const exchange of sentRequests || []) exchangeItems.push({ exchange, viewerRole: "sender" });
  for (const exchange of receivedRequests || []) exchangeItems.push({ exchange, viewerRole: "receiver" });

  const uniqueExchanges = [];
  const seenExchangeIds = new Set();
  for (const item of exchangeItems) {
    const exchangeId = String(item.exchange._id || item.exchange.id);
    if (!seenExchangeIds.has(exchangeId)) {
      seenExchangeIds.add(exchangeId);
      uniqueExchanges.push(item);
    }
  }
  uniqueExchanges.sort((first, second) => {
    const firstIsIncomingPending = first.viewerRole === "receiver" && first.exchange.status === "pending";
    const secondIsIncomingPending = second.viewerRole === "receiver" && second.exchange.status === "pending";
    if (firstIsIncomingPending !== secondIsIncomingPending) return firstIsIncomingPending ? -1 : 1;
    return new Date(second.exchange.createdAt) - new Date(first.exchange.createdAt);
  });

  const activeExchangeCount = uniqueExchanges.filter((item) => item.exchange.status === "accepted").length;
  const errorMessages = Object.values(apiErrors).filter(Boolean);

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl bg-emerald-700 px-6 py-8 text-white shadow-sm sm:px-9 sm:py-10">
        <div className="pointer-events-none absolute -right-14 -top-24 size-72 rounded-full bg-emerald-500/40 blur-3xl" />
        <div className="relative max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold text-emerald-50"><Sparkles size={14} /> Your learning space</span>
          <h1 className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl">Welcome back{authUser?.name ? `, ${authUser.name}` : ""}</h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-emerald-50 sm:text-base">Share what you know, find a peer learning partner, and keep every exchange in one place.</p>
          <Link to="/profile" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-emerald-800 transition hover:bg-emerald-50">Set up your profile <ArrowRight size={17} /></Link>
        </div>
      </section>

      <section aria-label="Account overview" className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Available credits", value: balanceLoaded && Number.isFinite(credits) ? credits : isLoading ? "..." : "—", detail: balanceLoaded ? "Available to reserve on acceptance" : "Balance not loaded", icon: Coins },
          { label: "Active exchanges", value: sentRequests !== null && receivedRequests !== null ? activeExchangeCount : isRefreshingExchanges ? "..." : "—", detail: "Accepted requests; pending requests are not active yet", icon: Repeat2 },
          { label: "Skills on your profile", value: skillsOffered && skillsWanted ? skillsOffered.length + skillsWanted.length : isLoading ? "..." : "—", detail: "Skills offered and wanted", icon: UsersRound },
        ].map(({ label, value, detail, icon: Icon }) => (
          <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between"><p className="text-sm font-medium text-slate-500">{label}</p><span className="flex size-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><Icon size={18} /></span></div>
            <p className="mt-5 text-3xl font-bold text-slate-400">{value}</p><p className="mt-1 text-xs text-slate-500">{detail}</p>
          </div>
        ))}
      </section>

      {errorMessages.length > 0 && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"><p>{errorMessages.join(" ")}</p><button type="button" onClick={() => setRetryCount((count) => count + 1)} disabled={isLoading} className="mt-2 font-bold underline disabled:opacity-50">{isLoading ? "Loading..." : "Retry dashboard data"}</button></div>}

      <section>
        <div className="mb-4 flex items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">Start here</p><h2 className="mt-1 text-xl font-bold text-slate-900">Quick actions</h2></div></div>
        <div className="grid gap-4 md:grid-cols-3">
          {quickActions.map(({ label, description, to, icon: Icon }) => <Link key={to} to={to} className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md">
            <span className="flex size-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><Icon size={19} /></span><h3 className="mt-4 font-semibold text-slate-900">{label}</h3><p className="mt-1 text-sm leading-6 text-slate-500">{description}</p><span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-emerald-700">Open <ArrowRight size={14} className="transition group-hover:translate-x-1" /></span>
          </Link>)}
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <div><div className="mb-4 flex items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">Your activity</p><h2 className="mt-1 text-xl font-bold">Recent exchanges</h2></div><div className="flex items-center gap-3"><button type="button" onClick={() => setExchangeRefreshCount((count) => count + 1)} disabled={isRefreshingExchanges} className="inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50"><RefreshCw size={15} className={isRefreshingExchanges ? "animate-spin" : ""} />{isRefreshingExchanges ? "Refreshing" : "Refresh"}</button><Link to="/exchanges" className="shrink-0 text-sm font-semibold text-emerald-700 hover:text-emerald-800">View all</Link></div></div>
          {exchangeActionMessage && <p role="status" className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{exchangeActionMessage}</p>}
          {uniqueExchanges.length ? <div className="space-y-3">{uniqueExchanges.map(({ exchange, viewerRole }) => <ExchangeCard key={exchange._id || exchange.id} exchange={exchange} viewerRole={viewerRole} onAccept={acceptExchange} onReject={rejectExchange} onCancel={cancelExchange} onComplete={completeExchange} onOpenChat={exchange.status === "accepted" || exchange.status === "completed" ? (selected) => navigate("/chat", { state: { conversation: selected, viewerRole } }) : undefined} onReview={viewerRole === "sender" ? (selected) => navigate("/exchanges", { state: { reviewExchange: selected } }) : undefined} />)}</div> : isRefreshingExchanges && (sentRequests === null || receivedRequests === null) ? <p className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500">Loading exchange activity...</p> : apiErrors.sent || apiErrors.received ? <p className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500">Exchange activity is unavailable until the request list loads.</p> : <EmptyState title="No exchange activity yet" description="Your latest sent and received requests will appear here when available." icon={Repeat2} />}
        </div>
        <div><div className="mb-4"><p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">Your skills</p><h2 className="mt-1 text-xl font-bold">Skills snapshot</h2></div><div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div><p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Offered</p><div className="flex flex-wrap gap-2">{skillsOffered === null ? <span className="text-sm text-slate-500">{apiErrors.skills ? "Skills could not be loaded." : "Loading skills..."}</span> : skillsOffered.length ? skillsOffered.map((skill) => <SkillTag key={skill._id}>{skill.name}</SkillTag>) : <span className="text-sm text-slate-500">No offered skills yet.</span>}</div></div><div><p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Wanted</p><div className="flex flex-wrap gap-2">{skillsWanted === null ? <span className="text-sm text-slate-500">{apiErrors.skills ? "Skills could not be loaded." : "Loading learning goals..."}</span> : skillsWanted.length ? skillsWanted.map((skill) => <SkillTag key={skill._id} muted>{skill.name}</SkillTag>) : <span className="text-sm text-slate-500">No learning goals yet.</span>}</div></div><Link to="/explore" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-emerald-200 px-4 py-2.5 text-sm font-bold text-emerald-800 hover:bg-emerald-50"><Compass size={16} /> Search offered skills <ArrowRight size={15} /></Link><p className="text-xs text-slate-500">Search is manual. SkillSync does not generate automatic matches.</p></div></div>
      </section>
    </div>
  );
}

export default DashboardPage;
