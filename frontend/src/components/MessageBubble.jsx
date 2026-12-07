// MessageBubble exchange message ko sender ke hisaab se left ya right align karta hai.
function MessageBubble({ message, isOwn }) {
  const time = message.createdAt ? new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";

  return (
    <div className={`flex w-full ${isOwn ? "justify-end" : "justify-start"}`}>
      <article className={`max-w-[88%] min-w-0 rounded-2xl px-4 py-3 sm:max-w-[75%] ${isOwn ? "rounded-br-md bg-emerald-600 text-white" : "rounded-bl-md bg-white text-slate-800 shadow-sm ring-1 ring-slate-200"}`}>
        <p className="break-words whitespace-pre-wrap text-sm leading-6">{message.text}</p>{time && <time className={`mt-1 block text-right text-[10px] ${isOwn ? "text-emerald-100" : "text-slate-400"}`}>{time}</time>}
      </article>
    </div>
  );
}

export default MessageBubble;
