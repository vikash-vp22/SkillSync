import { ArrowDownLeft, ArrowUpRight } from "lucide-react";

const transactionLabels = { reserved: "Credit reserved", transferred: "Credit transferred", refunded: "Credit refunded" };

// CreditTransactionRow ek ledger record ko earned ya spent direction ke saath dikhata hai.
function CreditTransactionRow({ transaction }) {
  const isEarned = transaction.direction === "credit";
  const date = transaction.createdAt ? new Date(transaction.createdAt).toLocaleDateString() : "Date unavailable";

  return (
    <article className="flex min-w-0 items-center gap-3 border-b border-slate-100 px-1 py-4 last:border-b-0 sm:gap-4">
      <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${isEarned ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{isEarned ? <ArrowDownLeft size={19} /> : <ArrowUpRight size={19} />}</span>
      <div className="min-w-0 flex-1"><h3 className="break-words text-sm font-semibold text-slate-900">{transactionLabels[transaction.type] || "Credit activity"}</h3><p className="mt-1 text-xs text-slate-500">{date}</p></div>
      <p className={`shrink-0 text-sm font-bold ${isEarned ? "text-emerald-700" : "text-amber-700"}`}>{isEarned ? "+" : "−"}{transaction.amount} {transaction.amount === 1 ? "credit" : "credits"}<span className="sr-only"> {isEarned ? "earned" : "spent"}</span></p>
    </article>
  );
}

export default CreditTransactionRow;
