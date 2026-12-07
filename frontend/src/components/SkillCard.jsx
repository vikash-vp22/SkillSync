import { Pencil, Trash2 } from "lucide-react";

// SkillCard User model ke embedded skill ko name aur available management actions ke saath dikhata hai.
function SkillCard({ skill, type, onEdit, onDelete }) {
  const typeLabel = type === "offered" ? "You can share" : "You want to learn";

  return (
    <article className="flex min-w-0 items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="min-w-0"><p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{typeLabel}</p><h3 className="mt-1 break-words font-semibold text-slate-900">{skill.name}</h3></div>
      <div className="flex shrink-0 items-center gap-1">
        <button type="button" disabled={!onEdit} onClick={() => onEdit?.(skill)} aria-label={`Edit ${skill.name}`} title={onEdit ? "Edit skill" : "Skill editing is not connected"} className="flex size-11 items-center justify-center rounded-xl text-slate-500 hover:bg-emerald-50 hover:text-emerald-700 disabled:cursor-not-allowed disabled:text-slate-300"><Pencil size={17} /></button>
        <button type="button" disabled={!onDelete} onClick={() => onDelete?.(skill)} aria-label={`Delete ${skill.name}`} title={onDelete ? "Delete skill" : "Skill deletion is not connected"} className="flex size-11 items-center justify-center rounded-xl text-slate-500 hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:text-slate-300"><Trash2 size={17} /></button>
      </div>
    </article>
  );
}

export default SkillCard;
