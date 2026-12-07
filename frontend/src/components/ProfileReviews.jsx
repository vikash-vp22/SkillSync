import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { Star } from "lucide-react";
import api from "../services/api.js";
import EmptyState from "./EmptyState.jsx";
import ReviewCard from "./ReviewCard.jsx";

// Ye component logged-in student ki reviews API se lata hai aur rating summary dikhata hai.
function ProfileReviews() {
  const userId = useSelector((state) => state.auth.user?.id);
  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  // Auth API ka safe user object id deta hai; profile section mount hone par us ID ki reviews mangte hain.
  useEffect(() => {
    async function getReviews() {
      if (!userId) {
        setErrorMessage("Profile user ID nahi mila. Dobara login karein.");
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setErrorMessage("");
      try {
        const response = await api.get(`/reviews/${userId}`);
        setReviews(response.data.reviews);
        setAverageRating(response.data.averageRating);
        setTotalReviews(response.data.totalReviews);
      } catch (error) {
        setErrorMessage(error.response?.data?.message || "Reviews load nahi ho sake.");
      } finally {
        setIsLoading(false);
      }
    }

    getReviews();
  }, [userId, retryCount]);

  return (
    <section>
      <div className="mb-4">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">Community feedback</p>
        <h2 className="mt-1 text-xl font-bold">Reviews and ratings</h2>
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <Star size={22} className="fill-amber-400 text-amber-400" />
        <p className="text-2xl font-bold text-slate-900">{averageRating ? averageRating.toFixed(1) : "0.0"}</p>
        <p className="text-sm text-slate-500">Average rating · {totalReviews} {totalReviews === 1 ? "review" : "reviews"}</p>
      </div>
      {errorMessage && <div role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{errorMessage}<button type="button" onClick={() => setRetryCount((count) => count + 1)} className="ml-3 font-bold underline">Retry</button></div>}
      {isLoading ? <p className="rounded-2xl border border-slate-200 bg-white p-5 text-center text-sm text-slate-500">Loading reviews...</p> : reviews.length ? (
        <div className="grid gap-3 md:grid-cols-2">
          {reviews.map((review) => <ReviewCard key={review._id} review={review} />)}
        </div>
      ) : !errorMessage && (
        <EmptyState title="No reviews to display" description="Reviews from completed exchanges will appear here when available." icon={Star} />
      )}
    </section>
  );
}

export default ProfileReviews;
