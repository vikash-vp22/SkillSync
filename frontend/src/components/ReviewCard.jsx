import { Star, UserRound } from "lucide-react";

// ReviewCard backend review document ka rating, optional comment aur date dikhata hai.
function ReviewCard({ review }) {
  const date = review.createdAt ? new Date(review.createdAt).toLocaleDateString() : "";

  return (
    <article className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500"><UserRound size={18} /></span><div className="min-w-0"><p className="font-semibold text-slate-900">Student review</p>{date && <time className="text-xs text-slate-500">{date}</time>}</div></div><span className="inline-flex shrink-0 items-center gap-1 text-sm font-bold text-amber-600"><Star size={15} fill="currentColor" />{review.rating} / 5</span></div>
      {review.comment ? <p className="mt-4 break-words text-sm leading-6 text-slate-600">{review.comment}</p> : <p className="mt-4 text-sm italic text-slate-400">No written comment.</p>}
    </article>
  );
}

export default ReviewCard;
