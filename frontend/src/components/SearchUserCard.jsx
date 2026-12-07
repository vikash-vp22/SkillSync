import { MapPin, UserRound, ArrowRight } from "lucide-react";
import SkillTag from "./SkillTag.jsx";

// SearchUserCard manual search response ka public profile aur offered skills dikhata hai.
function SearchUserCard({ user, onPreview, onRequest }) {
  const wantedSkills = user.skillsWanted || [];

  return (
    <article className="flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex min-w-0 items-start gap-3">
        {user.profilePicture ? <img src={user.profilePicture} alt={`${user.name} profile`} className="size-14 shrink-0 rounded-2xl object-cover" /> : <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700"><UserRound size={24} /></span>}
        <div className="min-w-0 flex-1"><h2 className="break-words text-lg font-bold text-slate-900">{user.name}</h2>{user.location && <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500"><MapPin size={14} />{user.location}</p>}</div>
      </div>
      <p className="mt-4 line-clamp-3 min-h-[3.75rem] break-words text-sm leading-6 text-slate-600">{user.bio || "This member has not added a bio yet."}</p>
      <div className="mt-4"><p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Skills offered</p><div className="flex flex-wrap gap-2">{user.skillsOffered?.length ? user.skillsOffered.map((skill) => <SkillTag key={skill._id || skill.name}>{skill.name}</SkillTag>) : <span className="text-xs text-slate-500">No offered skills shared.</span>}</div></div>
      <div className="mt-4"><p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Skills wanted</p><div className="flex flex-wrap gap-2">{wantedSkills.length ? wantedSkills.map((skill) => <SkillTag key={skill._id || skill.name} muted>{skill.name}</SkillTag>) : <span className="text-xs leading-5 text-slate-500">Not included in the current search response.</span>}</div></div>
      <div className="mt-auto flex flex-col gap-2 pt-5 sm:flex-row">
        <button type="button" onClick={() => onPreview?.(user)} disabled={!onPreview} className="min-h-11 flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-700 hover:border-emerald-200 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:text-slate-400">View profile</button>
        <button type="button" onClick={() => onRequest?.(user)} disabled={!onRequest} className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300">Request exchange <ArrowRight size={16} /></button>
      </div>
    </article>
  );
}

export default SearchUserCard;
