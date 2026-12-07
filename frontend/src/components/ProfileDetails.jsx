import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { MapPin, Pencil, UserRound } from "lucide-react";
import Modal from "./Modal.jsx";
import api from "../services/api.js";
import store from "../redux/store.js";
import { setCredentials } from "../redux/authSlice.js";

// Ye component profile GET/PATCH, display aur edit form sambhalta hai; ProfilePage.jsx ise render karta hai.
function ProfileDetails() {
  const dispatch = useDispatch();
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [profileError, setProfileError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState("");
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: "",
    bio: "",
    location: "",
    profilePicture: "",
  });

  // Profile page khulte hi GET request se backend current user ka safe profile bhejta hai.
  useEffect(() => {
    const fetchProfile = async () => {
      setIsLoading(true);
      setProfileError("");

      try {
        const response = await api.get("/users/profile");
        const loadedUser = response.data.user;

        setUser(loadedUser);
        setProfileForm({
          name: loadedUser.name || "",
          bio: loadedUser.bio || "",
          location: loadedUser.location || "",
          profilePicture: loadedUser.profilePicture || "",
        });
      } catch (error) {
        setProfileError(error.response?.data?.message || "Unable to load your profile.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchProfile();
  }, []);

  // Edit button par form ko latest profile values se bhar kar modal kholta hai.
  const openProfileEditor = () => {
    setSaveError("");
    setSaveSuccess("");
    setProfileForm({
      name: user?.name || "",
      bio: user?.bio || "",
      location: user?.location || "",
      profilePicture: user?.profilePicture || "",
    });
    setIsEditorOpen(true);
  };

  // Form submit par allowed profile fields PATCH hote hain; response local UI aur shared Redux user ko update karta hai.
  const saveProfile = async (event) => {
    event.preventDefault();
    if (isSaving) return;

    setIsSaving(true);
    setSaveError("");
    setSaveSuccess("");

    try {
      const response = await api.patch("/users/profile", {
        name: profileForm.name,
        bio: profileForm.bio,
        location: profileForm.location,
        profilePicture: profileForm.profilePicture,
      });
      const updatedUser = response.data.user;

      setUser(updatedUser);
      setProfileForm({
        name: updatedUser.name || "",
        bio: updatedUser.bio || "",
        location: updatedUser.location || "",
        profilePicture: updatedUser.profilePicture || "",
      });

      // Redux ka latest token preserve karke shared user details ko updated profile se merge karte hain.
      const latestAuth = store.getState().auth;
      dispatch(setCredentials({
        user: { ...(latestAuth.user || {}), ...updatedUser },
        accessToken: latestAuth.accessToken,
      }));

      setSaveSuccess("Profile updated successfully.");
      setIsEditorOpen(false);
    } catch (error) {
      setSaveError(error.response?.data?.message || "Unable to update your profile.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="space-y-8">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">Your account</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">My profile</h1>
          <p className="mt-2 text-sm text-slate-500">Share a little about yourself and the skills you want to exchange.</p>
        </div>
        <button
          type="button"
          onClick={openProfileEditor}
          disabled={isLoading || !user}
          className="inline-flex min-h-11 w-fit items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:border-emerald-200 hover:text-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Pencil size={16} /> Edit profile
        </button>
      </header>

      {isLoading && <p className="text-sm text-slate-500" role="status">Loading your profile...</p>}
      {profileError && <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">{profileError}</p>}
      {saveSuccess && <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">{saveSuccess}</p>}

      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          {user?.profilePicture ? (
            <img src={user.profilePicture} alt={`${user.name || "User"} profile`} className="size-20 shrink-0 rounded-3xl object-cover" />
          ) : (
            <div className="flex size-20 shrink-0 items-center justify-center rounded-3xl bg-emerald-50 text-emerald-700"><UserRound size={34} strokeWidth={1.6} /></div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="break-words text-2xl font-bold">{user?.name || "Your profile"}</h2>
              {!user && <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">Profile data not loaded</span>}
            </div>
            <p className="mt-2 break-words text-sm text-slate-500">{user?.email || "Email will appear when your profile is loaded."}</p>
            <p className="mt-4 flex items-center gap-2 text-sm text-slate-500"><MapPin size={16} />{user?.location || "Location not added"}</p>
          </div>
        </div>
        <div className="mt-7 grid gap-5 border-t border-slate-100 pt-6 md:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">About</p>
            <p className="mt-2 break-words text-sm leading-6 text-slate-600">{user?.bio || "Add a short bio to help other students get to know you."}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Profile picture</p>
            <p className="mt-2 break-all text-sm text-slate-500">{user?.profilePicture || "Add a profile picture URL in your profile settings."}</p>
          </div>
        </div>
      </div>

      {isEditorOpen && (
        <Modal title="Edit profile" description="Update the details other SkillSync members can see." onClose={() => setIsEditorOpen(false)}>
          <form onSubmit={saveProfile} className="space-y-4">
            <label className="block text-sm font-semibold text-slate-700">
              Full name
              <input name="name" value={profileForm.name} onChange={(event) => setProfileForm({ ...profileForm, name: event.target.value })} required placeholder="Your name" className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 px-3.5 py-3 text-sm outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100" />
            </label>
            <label className="block text-sm font-semibold text-slate-700">
              Bio
              <textarea name="bio" value={profileForm.bio} onChange={(event) => setProfileForm({ ...profileForm, bio: event.target.value })} maxLength={500} rows={3} placeholder="A few words about you" className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-3 text-sm outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100" />
            </label>
            <label className="block text-sm font-semibold text-slate-700">
              Location
              <input name="location" value={profileForm.location} onChange={(event) => setProfileForm({ ...profileForm, location: event.target.value })} maxLength={100} placeholder="City or region" className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 px-3.5 py-3 text-sm outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100" />
            </label>
            <label className="block text-sm font-semibold text-slate-700">
              Profile picture URL
              <input name="profilePicture" value={profileForm.profilePicture} onChange={(event) => setProfileForm({ ...profileForm, profilePicture: event.target.value })} type="url" placeholder="https://example.com/photo.jpg" className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 px-3.5 py-3 text-sm outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100" />
            </label>
            {saveError && <p className="text-sm text-rose-600" role="alert">{saveError}</p>}
            <div className="flex flex-wrap justify-end gap-3 pt-2">
              <button type="button" onClick={() => setIsEditorOpen(false)} disabled={isSaving} className="min-h-11 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50">Close</button>
              <button type="submit" disabled={isSaving} className="min-h-11 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500">{isSaving ? "Saving..." : "Save profile"}</button>
            </div>
          </form>
        </Modal>
      )}
    </section>
  );
}

export default ProfileDetails;
