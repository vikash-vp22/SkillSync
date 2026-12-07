// SkillTag ek skill ko consistent emerald label ke roop me dikhata hai.
function SkillTag({ children, muted = false }) {
  return <span className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold ${muted ? "bg-slate-100 text-slate-600" : "bg-emerald-50 text-emerald-800"}`}>{children}</span>;
}

export default SkillTag;
