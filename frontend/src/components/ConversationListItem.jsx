import { UserRound } from "lucide-react";

// ConversationListItem exchange participant aur requested skill ko chat list me dikhata hai.
function ConversationListItem({ conversation, active = false, onSelect }) {
  const otherUser = conversation.receiver?.name ? conversation.receiver : conversation.sender;
  const otherName = otherUser?.name || "Skill partner";

  return (
    <button type="button" onClick={() => onSelect?.(conversation)} disabled={!onSelect} className={`flex min-h-[76px] w-full min-w-0 items-center gap-3 border-b border-slate-100 px-4 py-3 text-left transition hover:bg-emerald-50/60 disabled:cursor-default ${active ? "bg-emerald-50" : "bg-white"}`}>
      {otherUser?.profilePicture ? <img src={otherUser.profilePicture} alt="" className="size-11 shrink-0 rounded-full object-cover" /> : <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-800"><UserRound size={18} /></span>}
      <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-slate-900">{otherName}</span><span className="mt-1 block truncate text-xs text-slate-500">{conversation.requestedSkill}</span><span className="mt-1 block text-[11px] capitalize text-slate-400">{conversation.status}</span></span>
    </button>
  );
}

export default ConversationListItem;
