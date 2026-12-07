import { useState } from "react";
import { Check, MessageCircle, UserRound } from "lucide-react";
import Modal from "./Modal.jsx";

const statusStyles = {
  pending: "bg-amber-50 text-amber-800",
  accepted: "bg-emerald-50 text-emerald-800",
  rejected: "bg-rose-50 text-rose-800",
  cancelled: "bg-slate-100 text-slate-600",
  completed: "bg-sky-50 text-sky-800",
};

const actionText = {
  accept: "Accept request",
  reject: "Reject request",
  cancel: "Cancel request",
  complete: "Confirm completion",
};

// ExchangeCard role aur current status ke hisaab se sirf allowed exchange actions dikhata hai.
function ExchangeCard({ exchange, viewerRole, onAccept, onReject, onCancel, onComplete, onOpenChat, onReview }) {
  const [confirmAction, setConfirmAction] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState("");
  const otherUser = viewerRole === "sender" ? exchange.receiver : exchange.sender;
  const otherName = otherUser?.name || (viewerRole === "sender" ? "Skill partner" : "Requesting student");
  const ownConfirmation = viewerRole === "sender" ? exchange.senderConfirmed : exchange.receiverConfirmed;
  const partnerConfirmation = viewerRole === "sender" ? exchange.receiverConfirmed : exchange.senderConfirmed;

  const requestAction = (action) => {
    setActionError("");
    setConfirmAction(action);
  };
  const finishAction = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setActionError("");

    // Har button apna named parent callback call karta hai; exchange ID current card se aati hai.
    let result;
    const exchangeId = exchange._id || exchange.id;
    if (confirmAction === "accept") result = await onAccept?.(exchangeId);
    else if (confirmAction === "reject") result = await onReject?.(exchangeId);
    else if (confirmAction === "cancel") result = await onCancel?.(exchangeId);
    else if (confirmAction === "complete") result = await onComplete?.(exchangeId);

    if (result?.success) {
      setConfirmAction("");
    } else {
      setActionError(result?.message || "Action complete nahi hui. Dobara try karein.");
    }
    setIsSubmitting(false);
  };

  return (
    <>
      <article className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3"><div className="flex min-w-0 items-center gap-3">{otherUser?.profilePicture ? <img src={otherUser.profilePicture} alt="" className="size-11 shrink-0 rounded-full object-cover" /> : <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700"><UserRound size={19} /></span>}<div className="min-w-0"><h3 className="break-words font-bold text-slate-900">{otherName}</h3><p className="text-xs text-slate-500">{viewerRole === "sender" ? "Sent request" : "Received request"}</p></div></div><span className={`rounded-full px-3 py-1.5 text-xs font-bold capitalize ${statusStyles[exchange.status] || "bg-slate-100 text-slate-600"}`}>{exchange.status}</span></div>
        <div className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2"><div><p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Skill to learn</p><p className="mt-1 break-words font-semibold text-slate-900">{exchange.requestedSkill}</p></div><div><p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Credit cost</p><p className="mt-1 font-semibold text-slate-900">{exchange.credits} credit</p></div></div>
        {exchange.message && <p className="mt-3 break-words text-sm leading-6 text-slate-600">{exchange.message}</p>}
        {exchange.status === "pending" && viewerRole === "sender" && <p className="mt-3 text-sm text-amber-800">Waiting for your skill partner to accept this request.</p>}
        {exchange.status === "accepted" && <><div className="mt-4 flex flex-wrap gap-3 text-xs text-slate-600"><span className="inline-flex items-center gap-1.5"><Check size={14} className={exchange.senderConfirmed ? "text-emerald-600" : "text-slate-300"} /> Requesting student confirmed</span><span className="inline-flex items-center gap-1.5"><Check size={14} className={exchange.receiverConfirmed ? "text-emerald-600" : "text-slate-300"} /> Skill partner confirmed</span></div><p className="mt-2 text-xs text-slate-500">{ownConfirmation ? "Aapki confirmation save hai; exchange dusre student ka wait kar raha hai." : partnerConfirmation ? "Dusre student ne confirm kiya hai; ab aapki confirmation chahiye." : "Exchange complete karne ke liye dono students ko confirm karna hoga."}</p></>}
        <div className="mt-4 flex flex-wrap gap-2">
          {exchange.status === "pending" && viewerRole === "receiver" && onAccept && <button type="button" onClick={() => requestAction("accept")} className="min-h-11 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700">Accept</button>}
          {exchange.status === "pending" && viewerRole === "receiver" && onReject && <button type="button" onClick={() => requestAction("reject")} className="min-h-11 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50">Reject</button>}
          {exchange.status === "pending" && viewerRole === "sender" && onCancel && <button type="button" onClick={() => requestAction("cancel")} className="min-h-11 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50">Cancel request</button>}
          {exchange.status === "accepted" && viewerRole === "sender" && onCancel && <button type="button" onClick={() => requestAction("cancel")} className="min-h-11 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50">Cancel and refund</button>}
          {exchange.status === "accepted" && onComplete && <button type="button" disabled={ownConfirmation} onClick={() => requestAction("complete")} className="min-h-11 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300">{ownConfirmation ? "Your confirmation is saved" : "Confirm completion"}</button>}
          {exchange.status === "completed" && viewerRole === "sender" && onReview && <button type="button" onClick={() => onReview(exchange)} className="min-h-11 rounded-xl border border-emerald-200 px-4 py-2.5 text-sm font-bold text-emerald-800 hover:bg-emerald-50">Leave a review</button>}
          {onOpenChat && <button type="button" onClick={() => onOpenChat(exchange)} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-100"><MessageCircle size={16} /> Message</button>}
        </div>
      </article>
      {confirmAction && <Modal title={actionText[confirmAction]} description={`Confirm that you want to ${confirmAction} this one-way skill exchange.`} onClose={() => { if (!isSubmitting) setConfirmAction(""); }}><p className="text-sm leading-6 text-slate-600">{confirmAction === "complete" ? "This records only your confirmation. The exchange completes after both students confirm." : confirmAction === "cancel" && exchange.status === "accepted" ? "The reserved credit will return to the student who requested the skill when cancellation succeeds." : "This action updates the exchange status for both students."}</p>{actionError && <p role="alert" className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{actionError}</p>}<div className="mt-5 flex flex-wrap justify-end gap-3"><button type="button" disabled={isSubmitting} onClick={() => setConfirmAction("")} className="min-h-11 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50">Go back</button><button type="button" disabled={isSubmitting} onClick={finishAction} className="min-h-11 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300">{isSubmitting ? "Saving..." : "Confirm"}</button></div></Modal>}
    </>
  );
}

export default ExchangeCard;
