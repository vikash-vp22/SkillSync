import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { ArrowDownLeft, ArrowUpRight, Coins, History } from "lucide-react";
import api from "../services/api.js";
import EmptyState from "../components/EmptyState.jsx";
import CreditTransactionRow from "../components/CreditTransactionRow.jsx";
import store from "../redux/store.js";
import { setCredentials } from "../redux/authSlice.js";
import { isLogoutInProgress } from "../services/authService.js";

// CreditsPage balance aur transaction history ko backend se load karke dikhata hai.
function CreditsPage() {
  const authUser = useSelector((state) => state.auth.user);
  const userId = authUser?.id || authUser?._id;
  const credits = authUser?.credits;
  const [balanceUserId, setBalanceUserId] = useState(null);
  const balanceLoaded = balanceUserId !== null && String(balanceUserId) === String(userId);
  const [transactions, setTransactions] = useState([]);
  const [balanceLoading, setBalanceLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [balanceError, setBalanceError] = useState("");
  const [historyError, setHistoryError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  // Balance backend se refresh hota hai aur shared Redux user ke credits field me save hota hai.
  useEffect(() => {
    let isActive = true;

    async function getBalance() {
      setBalanceLoading(true);
      setBalanceError("");
      try {
        const response = await api.get("/credits/balance");
        if (!Number.isFinite(response.data.credits)) throw new Error("Balance response was invalid.");
        const latestAuth = store.getState().auth;
        const latestUserId = latestAuth.user?.id || latestAuth.user?._id;

        // Logout ya account switch ke baad purane request ka balance Redux me save nahi hota.
        if (isActive && latestAuth.user && !isLogoutInProgress() && String(latestUserId) === String(userId)) {
          store.dispatch(setCredentials({
            user: { ...latestAuth.user, credits: response.data.credits },
            accessToken: latestAuth.accessToken,
          }));
          setBalanceUserId(String(userId));
        }
      } catch (error) {
        if (isActive) {
          setBalanceUserId(null);
          setBalanceError(error.response?.data?.message || "Credit balance load nahi ho saka.");
        }
      } finally {
        if (isActive) setBalanceLoading(false);
      }
    }

    // History API ledger records deta hai; balance fail ho tab bhi history alag se load hoti hai.
    async function getHistory() {
      setHistoryLoading(true);
      setHistoryError("");
      try {
        const response = await api.get("/credits/history");
        if (isActive) setTransactions(response.data.transactions);
      } catch (error) {
        if (isActive) setHistoryError(error.response?.data?.message || "Credit history load nahi ho saki.");
      } finally {
        if (isActive) setHistoryLoading(false);
      }
    }

    getBalance();
    getHistory();
    return () => {
      isActive = false;
    };
  }, [retryCount, userId]);

  return (
    <div className="space-y-8">
      <header><p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">Your account</p><h1 className="mt-1 text-3xl font-bold tracking-tight">Credits</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">See your available balance and the credit activity connected to your exchanges.</p></header>
      <section className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        <div className="relative overflow-hidden rounded-3xl bg-emerald-700 p-6 text-white shadow-sm sm:p-8"><div className="pointer-events-none absolute -right-12 -top-14 size-48 rounded-full bg-emerald-500/40 blur-2xl" /><div className="relative"><div className="flex items-center justify-between"><p className="text-sm font-semibold text-emerald-50">Available balance</p><span className="flex size-10 items-center justify-center rounded-xl bg-white/15"><Coins size={20} /></span></div><p className="mt-7 text-5xl font-bold tracking-tight">{balanceLoading && !balanceLoaded ? "..." : balanceLoaded && Number.isFinite(credits) ? credits : "—"}</p><p className="mt-2 text-sm text-emerald-50">{balanceError ? balanceError : balanceLoaded ? "Credits available for accepted exchanges." : "Balance has not been loaded."}</p>{balanceError && <button type="button" disabled={balanceLoading} onClick={() => setRetryCount((count) => count + 1)} className="mt-3 text-sm font-bold underline disabled:opacity-50">Retry</button>}</div></div>
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"><h2 className="text-lg font-bold">How credits work</h2><div className="mt-5 space-y-4 text-sm leading-6 text-slate-600"><p className="flex gap-3"><span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700"><ArrowUpRight size={14} /></span>Creating a request does not use a credit. One credit is reserved from the student who requested the skill when their peer accepts.</p><p className="flex gap-3"><span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700"><ArrowDownLeft size={14} /></span>After both students confirm completion, the reserved credit goes to the skill partner who shared the requested skill.</p><p className="flex gap-3"><span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600"><History size={14} /></span>If an accepted exchange is cancelled, the reserved credit returns to the student who made the request.</p></div></div>
      </section>
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"><div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">Ledger</p><h2 className="mt-1 text-xl font-bold">Credit history</h2></div><p className="text-xs text-slate-500">Reserved, transferred, and refunded activity</p></div>
        {historyLoading ? <p className="py-6 text-center text-sm text-slate-500">Loading credit history...</p> : historyError ? <div role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{historyError}<button type="button" onClick={() => setRetryCount((count) => count + 1)} className="ml-3 font-bold underline">Retry</button></div> : transactions.length ? <div>{transactions.map((transaction) => <CreditTransactionRow key={transaction._id} transaction={transaction} />)}</div> : <EmptyState title="No credit activity to show" description="Your credit transaction history is empty." icon={History} />}
      </section>
    </div>
  );
}

export default CreditsPage;
