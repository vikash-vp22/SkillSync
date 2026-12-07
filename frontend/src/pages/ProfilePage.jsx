import { LogOut } from "lucide-react";
import { useOutletContext } from "react-router-dom";
import ProfileDetails from "../components/ProfileDetails.jsx";
import ProfileSkills from "../components/ProfileSkills.jsx";
import ProfileReviews from "../components/ProfileReviews.jsx";

// Ye page profile ke teen sections jodta hai; App.jsx ise /profile route par render karta hai.
function ProfilePage() {
  const { handleLogout, isLoggingOut, logoutError } = useOutletContext();

  return (
    <div className="space-y-8">
      <ProfileDetails />
      <ProfileSkills />
      <ProfileReviews />
      <section className="border-t border-slate-200 pt-6">
        {logoutError && <p className="mb-3 text-sm text-red-600" role="alert">{logoutError}</p>}
        <button type="button" onClick={handleLogout} disabled={isLoggingOut} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-wait disabled:opacity-60">
          <LogOut size={17} />{isLoggingOut ? "Logging out..." : "Log out"}
        </button>
      </section>
    </div>
  );
}

export default ProfilePage;
