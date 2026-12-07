import { useCallback, useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowDownLeft, ArrowUpRight, Check, Clock3, Repeat2, Star } from "lucide-react";
import api from "../services/api.js";
import EmptyState from "../components/EmptyState.jsx";
import ExchangeCard from "../components/ExchangeCard.jsx";
import Modal from "../components/Modal.jsx";
import store from "../redux/store.js";
import { setCredentials } from "../redux/authSlice.js";
import { isLogoutInProgress } from "../services/authService.js";

const statuses = [
  { name: "Pending", detail: "The receiver can accept or reject; the sender can cancel.", color: "bg-amber-50 text-amber-800" },
  { name: "Accepted", detail: "One credit is reserved. The sender may cancel and receive a refund.", color: "bg-emerald-50 text-emerald-800" },
  { name: "Completed", detail: "Both participants confirmed and the reserved credit was transferred.", color: "bg-sky-50 text-sky-800" },
  { name: "Rejected or cancelled", detail: "Rejected and cancelled requests are closed.", color: "bg-slate-100 text-slate-700" },
];

// ExchangesPage API se sent/received requests lata hai aur action buttons ko backend handlers se jodta hai.
function ExchangesPage() {
  const authUser = useSelector((state) => state.auth.user);
  const userId = authUser?.id || authUser?._id;
  const [activeTab, setActiveTab] = useState("sent");
  const [sentRequests, setSentRequests] = useState([]);
  const [receivedRequests, setReceivedRequests] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [refreshWarning, setRefreshWarning] = useState("");
  const [balanceWarning, setBalanceWarning] = useState("");
  const [isRefreshingBalance, setIsRefreshingBalance] = useState(false);
  const [actionMessage, setActionMessage] = useState("");
  const location = useLocation();
  // Dashboard se Review click ho toh isi page ka existing review modal shuru se khulta hai.
  const [reviewExchange, setReviewExchange] = useState(() => location.state?.reviewExchange || null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState("");
  const [reviewSuccess, setReviewSuccess] = useState("");
  const balanceRequestNumber = useRef(0);
  const isPageActive = useRef(true);
  const navigate = useNavigate();
  const requests = activeTab === "sent" ? sentRequests : receivedRequests;

  useEffect(() => {
    isPageActive.current = true;
    return () => {
      isPageActive.current = false;
      balanceRequestNumber.current += 1;
    };
  }, []);

  // GET response me backend ke actual confirmation fields aur populated peer details aate hain.
  const getSentExchanges = useCallback(async () => {
    try {
      const response = await api.get("/exchanges/sent");
      setSentRequests(response.data.requests);
      return true;
    } catch {
      return false;
    }
  }, []);

  // Received list me backend sender ka public profile populate karke deta hai.
  const getReceivedExchanges = useCallback(async () => {
    try {
      const response = await api.get("/exchanges/received");
      setReceivedRequests(response.data.requests);
      return true;
    } catch {
      return false;
    }
  }, []);

  // PATCH response ko dono lists me merge karte hain aur populated peer details ko preserve karte hain.
  const updateExchangeLists = useCallback((updatedExchange) => {
    const updateList = (list) => list.map((item) => {
      if (item._id !== updatedExchange._id) return item;
      return { ...item, ...updatedExchange, sender: item.sender, receiver: item.receiver };
    });
    setSentRequests(updateList);
    setReceivedRequests(updateList);
  }, []);

  // Dono named GET functions ko ek saath chalate hain; false ka matlab kam se kam ek list load nahi hui.
  const refreshExchangeLists = useCallback(async () => {
    setIsRefreshing(true);
    const results = await Promise.all([getSentExchanges(), getReceivedExchanges()]);
    setIsRefreshing(false);
    return results[0] && results[1];
  }, [getSentExchanges, getReceivedExchanges]);

  // Credit badalne ke baad latest backend balance laate hain aur current Redux user me merge karte hain.
  const refreshCredits = useCallback(async () => {
    if (!isPageActive.current) return true;

    const requestNumber = balanceRequestNumber.current + 1;
    balanceRequestNumber.current = requestNumber;
    setIsRefreshingBalance(true);

    try {
      const response = await api.get("/credits/balance");
      if (!isPageActive.current || requestNumber !== balanceRequestNumber.current) return true;
      if (!Number.isFinite(response.data.credits)) return false;

      const latestAuth = store.getState().auth;
      const latestUserId = latestAuth.user?.id || latestAuth.user?._id;
      if (!latestAuth.user || isLogoutInProgress() || String(latestUserId) !== String(userId)) return true;

      store.dispatch(setCredentials({
        user: { ...latestAuth.user, credits: response.data.credits },
        accessToken: latestAuth.accessToken,
      }));
      return true;
    } catch {
      return false;
    } finally {
      if (requestNumber === balanceRequestNumber.current) setIsRefreshingBalance(false);
    }
  }, [userId]);

  // Page pehli baar khulte hi dono request lists backend se load hoti hain.
  useEffect(() => {
    const loadRequests = async () => {
      setIsLoading(true);
      setErrorMessage("");
      const loaded = await refreshExchangeLists();
      if (!loaded) setErrorMessage("Exchange requests load nahi ho sake. Dobara try karein.");
      setIsLoading(false);
    };
    loadRequests();
  }, [refreshExchangeLists]);

  // Receiver hi pending request accept kar sakta hai; credit reservation backend transaction karta hai.
  const acceptExchange = useCallback(async (exchangeId) => {
    try {
      const response = await api.patch(`/exchanges/${exchangeId}/accept`);
      updateExchangeLists(response.data.exchange);
      setActionMessage("Request accepted. One credit was reserved by the backend.");
      const refreshed = await refreshExchangeLists();
      setRefreshWarning(refreshed ? "" : "Request accepted, lekin list refresh nahi hui. Retry refresh karein.");
      return { success: true };
    } catch (error) {
      return { success: false, message: error.response?.data?.message || "Request accept nahi ho saki." };
    }
  }, [refreshExchangeLists, updateExchangeLists]);

  // Receiver hi pending request reject kar sakta hai; status permission backend dobara verify karta hai.
  const rejectExchange = useCallback(async (exchangeId) => {
    try {
      const response = await api.patch(`/exchanges/${exchangeId}/reject`);
      updateExchangeLists(response.data.exchange);
      setActionMessage("Exchange request rejected.");
      const refreshed = await refreshExchangeLists();
      setRefreshWarning(refreshed ? "" : "Request reject hui, lekin list refresh nahi hui. Retry refresh karein.");
      return { success: true };
    } catch (error) {
      return { success: false, message: error.response?.data?.message || "Request reject nahi ho saki." };
    }
  }, [refreshExchangeLists, updateExchangeLists]);

  // Sender pending ya accepted request cancel kar sakta hai; accepted case ka refund backend karta hai.
  const cancelExchange = useCallback(async (exchangeId) => {
    const previousRequest = sentRequests.find((request) => request._id === exchangeId);
    const creditRefundExpected = previousRequest?.status === "accepted";
    try {
      const response = await api.patch(`/exchanges/${exchangeId}/cancel`);
      updateExchangeLists(response.data.exchange);
      setActionMessage("Exchange request cancelled. Any required refund was handled by the backend.");
      setBalanceWarning("");
      const refreshed = await refreshExchangeLists();
      setRefreshWarning(refreshed ? "" : "Request cancel hui, lekin list refresh nahi hui. Retry refresh karein.");
      if (creditRefundExpected && !(await refreshCredits())) {
        setBalanceWarning("Request cancel hui, lekin credit balance refresh nahi hua. Retry karein.");
      }
      return { success: true };
    } catch (error) {
      return { success: false, message: error.response?.data?.message || "Request cancel nahi ho saki." };
    }
  }, [refreshCredits, refreshExchangeLists, sentRequests, updateExchangeLists]);

  // Participant ki apni confirmation backend ko bhejte hain; dono true hone par backend complete karta hai.
  const completeExchange = useCallback(async (exchangeId) => {
    try {
      const response = await api.patch(`/exchanges/${exchangeId}/complete`);
      updateExchangeLists(response.data.exchange);
      setActionMessage(response.data.status === "completed"
        ? "Dono students ne confirm kiya; exchange complete hua aur reserved credit transfer hua."
        : "Aapki confirmation save hui. Exchange dusre student ki confirmation ka wait kar raha hai.");
      const refreshed = await refreshExchangeLists();
      setRefreshWarning(refreshed ? "" : "Confirmation save hui, lekin list refresh nahi hui. Retry refresh karein.");
      const teacherId = response.data.exchange.receiver;
      const currentStudentReceivedCredit = response.data.status === "completed" && String(teacherId) === String(userId);
      setBalanceWarning("");
      if (currentStudentReceivedCredit && !(await refreshCredits())) {
        setBalanceWarning("Exchange complete hua, lekin credit balance refresh nahi hua. Retry karein.");
      }
      return { success: true };
    } catch (error) {
      return { success: false, message: error.response?.data?.message || "Confirmation save nahi ho saki." };
    }
  }, [refreshCredits, refreshExchangeLists, updateExchangeLists, userId]);

  const openReviewForm = (exchange) => {
    setReviewExchange(exchange);
    setRating(0);
    setComment("");
    setReviewError("");
  };

  // Learner review form POST request bhejta hai; backend completed status aur duplicate review check karta hai.
  const submitReview = async (event) => {
    event.preventDefault();
    if (!reviewExchange || rating < 1 || rating > 5 || isSubmittingReview) return;

    setIsSubmittingReview(true);
    setReviewError("");
    setReviewSuccess("");
    try {
      await api.post("/reviews", {
        exchangeId: reviewExchange._id || reviewExchange.id,
        rating,
        comment: comment.trim(),
      });
      setReviewSuccess("Review successfully submitted.");
      setReviewExchange(null);
    } catch (error) {
      setReviewError(error.response?.data?.message || "Review submit nahi ho saka. Dobara try karein.");
    } finally {
      setIsSubmittingReview(false);
    }
  };

  return (
    <div className="space-y-8">
      <header><p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">Peer learning</p><h1 className="mt-1 text-3xl font-bold tracking-tight">Exchange requests</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Manage one-way skill exchange requests. Each accepted request reserves one credit from the student who requested the skill.</p></header>
      <section className="rounded-2xl border border-slate-200 bg-white p-2 shadow-sm" aria-label="Exchange request tabs"><div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <button type="button" onClick={() => setActiveTab("sent")} aria-pressed={activeTab === "sent"} className={`flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition ${activeTab === "sent" ? "bg-emerald-600 text-white" : "text-slate-600 hover:bg-slate-50"}`}><ArrowUpRight size={17} /> Sent requests</button>
        <button type="button" onClick={() => setActiveTab("received")} aria-pressed={activeTab === "received"} className={`flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition ${activeTab === "received" ? "bg-emerald-600 text-white" : "text-slate-600 hover:bg-slate-50"}`}><ArrowDownLeft size={17} /> Received requests</button>
      </div></section>

      {errorMessage && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{errorMessage}<button type="button" onClick={async () => { setErrorMessage(""); if (!await refreshExchangeLists()) setErrorMessage("Exchange requests load nahi ho sake. Dobara try karein."); }} className="ml-3 font-bold underline">Retry</button></div>}
      {actionMessage && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{actionMessage}</p>}
      {reviewSuccess && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{reviewSuccess}</p>}
      {refreshWarning && <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">{refreshWarning}<button type="button" disabled={isRefreshing} onClick={async () => { const refreshed = await refreshExchangeLists(); setRefreshWarning(refreshed ? "" : "List abhi refresh nahi hui. Dobara try karein."); }} className="ml-3 font-bold underline disabled:opacity-50">{isRefreshing ? "Refreshing..." : "Retry refresh"}</button></p>}
      {balanceWarning && <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">{balanceWarning}<button type="button" disabled={isRefreshingBalance} onClick={async () => { const refreshed = await refreshCredits(); setBalanceWarning(refreshed ? "" : "Credit balance abhi refresh nahi hua. Dobara try karein."); }} className="ml-3 font-bold underline disabled:opacity-50">{isRefreshingBalance ? "Refreshing..." : "Retry balance"}</button></p>}
      {isLoading ? <p className="py-8 text-center text-sm text-slate-500">Loading exchange requests...</p> : requests.length ? <section className="grid min-w-0 gap-4 xl:grid-cols-2" aria-label={`${activeTab} exchange requests`}>{requests.map((exchange) => <ExchangeCard key={exchange._id || exchange.id} exchange={exchange} viewerRole={activeTab === "sent" ? "sender" : "receiver"} onAccept={acceptExchange} onReject={rejectExchange} onCancel={cancelExchange} onComplete={completeExchange} onReview={openReviewForm} onOpenChat={(selected) => navigate("/chat", { state: { conversation: selected, viewerRole: activeTab === "sent" ? "sender" : "receiver" } })} />)}</section> : !errorMessage && <EmptyState title={activeTab === "sent" ? "No sent requests" : "No received requests"} description="Exchange requests will appear here when you send or receive them." icon={Repeat2} />}

      <section><div className="mb-4"><p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">Request lifecycle</p><h2 className="mt-1 text-xl font-bold">Understand each status</h2></div><div className="grid gap-3 sm:grid-cols-2">{statuses.map(({ name, detail, color }) => <div key={name} className="flex min-w-0 items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4"><span className={`mt-0.5 inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${color}`}>{name === "Pending" ? <Clock3 size={13} /> : <Check size={13} />}{name}</span><p className="text-sm leading-6 text-slate-600">{detail}</p></div>)}</div></section>

      {reviewExchange && <Modal title="Review this exchange" description="The student who requested this skill can review their skill partner after the exchange is completed." onClose={() => { if (!isSubmittingReview) setReviewExchange(null); }}><form onSubmit={submitReview} className="space-y-4"><fieldset><legend className="text-sm font-semibold text-slate-700">Your rating</legend><div className="mt-2 flex flex-wrap gap-1">{[1, 2, 3, 4, 5].map((value) => <button key={value} type="button" disabled={isSubmittingReview} onClick={() => setRating(value)} aria-label={`${value} star${value > 1 ? "s" : ""}`} aria-pressed={rating === value} className="flex size-11 items-center justify-center rounded-lg text-amber-500 hover:bg-amber-50 disabled:opacity-50"><Star size={20} fill={value <= rating ? "currentColor" : "none"} /></button>)}</div></fieldset><label className="block text-sm font-semibold text-slate-700">Comment <span className="font-normal text-slate-400">(optional)</span><textarea value={comment} onChange={(event) => setComment(event.target.value)} disabled={isSubmittingReview} maxLength={500} rows={4} placeholder="Share a helpful note" className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-3 text-sm outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100 disabled:bg-slate-50" /></label>{reviewError && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{reviewError}</p>}<div className="flex flex-wrap justify-end gap-3"><button type="button" disabled={isSubmittingReview} onClick={() => setReviewExchange(null)} className="min-h-11 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50">Close</button><button type="submit" disabled={isSubmittingReview || rating < 1} className="min-h-11 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500">{isSubmittingReview ? "Submitting..." : "Submit review"}</button></div></form></Modal>}
    </div>
  );
}

export default ExchangesPage;
