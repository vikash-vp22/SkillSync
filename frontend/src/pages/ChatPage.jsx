import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { MessageCircle, Search, Send, UserRound, MessageSquareText, Video } from "lucide-react";
import { useSelector } from "react-redux";
import api from "../services/api.js";
import { getSocket, reconnectSocket } from "../services/socket.js";
import EmptyState from "../components/EmptyState.jsx";
import ConversationListItem from "../components/ConversationListItem.jsx";
import MessageBubble from "../components/MessageBubble.jsx";

// ChatPage exchange requests se conversation list banata hai aur selected exchange ki saved history dikhata hai.
function ChatPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const currentUserId = useSelector((state) => state.auth.user?.id);
  const [sentExchanges, setSentExchanges] = useState([]);
  const [receivedExchanges, setReceivedExchanges] = useState([]);
  const [isLoadingConversations, setIsLoadingConversations] = useState(true);
  const [conversationError, setConversationError] = useState("");
  const [conversationRetry, setConversationRetry] = useState(0);
  const [messages, setMessages] = useState([]);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [messageError, setMessageError] = useState("");
  const [messageRetry, setMessageRetry] = useState(0);
  const [draftMessage, setDraftMessage] = useState("");
  const [isSendingMessage, setIsSendingMessage] = useState(false);
  const [isSocketConnected, setIsSocketConnected] = useState(false);
  const [socketError, setSocketError] = useState("");
  const pendingMessageRef = useRef(null);
  const [conversationSearch, setConversationSearch] = useState("");
  const [activeConversation, setActiveConversation] = useState(() => {
    const conversation = location.state?.conversation;
    return conversation ? { ...conversation, viewerRole: location.state?.viewerRole } : null;
  });
  const [showChatPreview, setShowChatPreview] = useState(Boolean(location.state?.conversation));

  // Sent aur received exchange alag endpoints se aate hain; har list ka role message alignment ke liye rakha jata hai.
  useEffect(() => {
    let isCurrent = true;

    async function getSentExchanges() {
      try {
        const response = await api.get("/exchanges/sent");
        if (isCurrent) setSentExchanges(response.data.requests);
        return response.data.requests;
      } catch (error) {
        if (isCurrent) setConversationError(error.response?.data?.message || "Sent conversations load nahi ho sakin.");
        return [];
      }
    }

    async function getReceivedExchanges() {
      try {
        const response = await api.get("/exchanges/received");
        if (isCurrent) setReceivedExchanges(response.data.requests);
        return response.data.requests;
      } catch (error) {
        if (isCurrent) setConversationError(error.response?.data?.message || "Received conversations load nahi ho sakin.");
        return [];
      }
    }

    async function loadConversations() {
      setIsLoadingConversations(true);
      setConversationError("");
      const [sentRequests, receivedRequests] = await Promise.all([getSentExchanges(), getReceivedExchanges()]);
      if (isCurrent) {
        // Exchange card se aaye route-state ID ko API se load hui list me dhoondh kar select karte hain.
        const loadedConversations = [];
        for (const exchange of sentRequests) loadedConversations.push({ ...exchange, viewerRole: "sender" });
        for (const exchange of receivedRequests) {
          if (!loadedConversations.some((item) => item._id === exchange._id)) {
            loadedConversations.push({ ...exchange, viewerRole: "receiver" });
          }
        }

        const routeConversation = location.state?.conversation;
        const routeExchangeId = routeConversation?._id || routeConversation?.id;
        const matchingConversation = loadedConversations.find((item) => (item._id || item.id) === routeExchangeId);
        if (matchingConversation) {
          setActiveConversation(matchingConversation);
          setShowChatPreview(true);
        }
        setIsLoadingConversations(false);
      }
    }

    loadConversations();
    return () => {
      isCurrent = false;
    };
  }, [conversationRetry, location.state?.conversation, location.state?.viewerRole]);

  // Har exchange apni alag conversation hai; duplicate exchange ID ko list me dobara nahi jodte.
  const conversations = [];
  for (const exchange of sentExchanges) {
    if (!conversations.some((item) => item._id === exchange._id)) {
      conversations.push({ ...exchange, viewerRole: "sender" });
    }
  }
  for (const exchange of receivedExchanges) {
    if (!conversations.some((item) => item._id === exchange._id)) {
      conversations.push({ ...exchange, viewerRole: "receiver" });
    }
  }

  const activeExchangeId = activeConversation?._id || activeConversation?.id;

  // Shared socket par room join, incoming messages aur connection errors ke listeners lagate hain.
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return undefined;

    // Backend joinRoom string ya { exchangeId } leta hai; connect par current room dobara join hota hai.
    const joinRoom = () => {
      setIsSocketConnected(true);
      setSocketError("");
      if (activeExchangeId) socket.emit("joinRoom", { exchangeId: activeExchangeId });
    };

    const handleDisconnect = () => {
      setIsSocketConnected(false);
      if (pendingMessageRef.current) {
        pendingMessageRef.current = null;
        setIsSendingMessage(false);
      }
    };

    // Server ka saved message hi UI me source of truth hai; ID se duplicate event ko skip karte hain.
    const handleReceiveMessage = (message) => {
      const pendingMessage = pendingMessageRef.current;
      const isOwnPendingMessage = String(message.senderId) === String(currentUserId)
        && String(message.exchangeId) === String(pendingMessage?.exchangeId)
        && message.text === pendingMessage?.text;

      if (isOwnPendingMessage) {
        pendingMessageRef.current = null;
        setDraftMessage("");
        setIsSendingMessage(false);
      }
      if (String(message.exchangeId) !== String(activeExchangeId)) return;

      setMessages((currentMessages) => {
        if (currentMessages.some((item) => item._id === message._id)) return currentMessages;
        return [...currentMessages, message].sort((first, second) => new Date(first.createdAt) - new Date(second.createdAt));
      });
    };

    // Backend chatError ka payload { message } hai; failed send par draft text input me bana rehta hai.
    const handleChatError = (error) => {
      setSocketError(error?.message || "Chat me error aaya.");
      if (pendingMessageRef.current) {
        pendingMessageRef.current = null;
        setIsSendingMessage(false);
      }
    };

    const handleConnectionError = (error) => {
      setIsSocketConnected(false);
      setSocketError(error.message || "Chat server se connection nahi ho saka.");
    };

    socket.on("connect", joinRoom);
    socket.on("disconnect", handleDisconnect);
    socket.on("receiveMessage", handleReceiveMessage);
    socket.on("chatError", handleChatError);
    socket.on("connect_error", handleConnectionError);
    if (socket.connected) joinRoom();

    return () => {
      socket.off("connect", joinRoom);
      socket.off("disconnect", handleDisconnect);
      socket.off("receiveMessage", handleReceiveMessage);
      socket.off("chatError", handleChatError);
      socket.off("connect_error", handleConnectionError);
    };
  }, [activeExchangeId, currentUserId]);

  // Selection par messages clear hote hain; effect cleanup purani request ko state badalne se rokta hai.
  useEffect(() => {
    let isCurrent = true;

    async function getMessages(exchangeId) {
      setMessages([]);
      setMessageError("");
      if (!exchangeId) {
        setIsLoadingMessages(false);
        return;
      }

      setIsLoadingMessages(true);
      const url = "/chat/" + exchangeId + "/messages";
      try {
        const response = await api.get(url);
        if (isCurrent) {
          // History fetch ke dauran live message aaya ho to ID se merge karke dono ko preserve karte hain.
          setMessages((currentMessages) => {
            const combinedMessages = [...response.data.messages];
            for (const message of currentMessages) {
              if (!combinedMessages.some((item) => item._id === message._id)) combinedMessages.push(message);
            }
            return combinedMessages.sort((first, second) => new Date(first.createdAt) - new Date(second.createdAt));
          });
        }
      } catch (error) {
        if (isCurrent) setMessageError(error.response?.data?.message || "Messages load nahi ho sake.");
      } finally {
        if (isCurrent) setIsLoadingMessages(false);
      }
    }

    getMessages(activeExchangeId);
    return () => {
      isCurrent = false;
    };
  }, [activeExchangeId, messageRetry]);

  const filteredConversations = conversations.filter((conversation) => {
    const otherUser = conversation.viewerRole === "sender" ? conversation.receiver : conversation.sender;
    const searchText = `${otherUser?.name || ""} ${conversation.requestedSkill || ""}`.toLowerCase();
    return searchText.includes(conversationSearch.trim().toLowerCase());
  });

  const selectConversation = (conversation) => {
    setMessages([]);
    setMessageError("");
    setActiveConversation(conversation);
    setShowChatPreview(true);
  };

  // Message tabhi bhejte hain jab selected exchange ka socket connected ho; input echo milne tak safe rehta hai.
  const sendMessage = (event) => {
    event.preventDefault();
    const text = draftMessage.trim();
    const socket = getSocket();
    if (!activeExchangeId || !text || text.length > 1000 || isSendingMessage) return;
    if (!socket?.connected) {
      setSocketError("Chat server disconnected hai. Reconnect hone ke baad try karein.");
      return;
    }

    setSocketError("");
    setIsSendingMessage(true);
    pendingMessageRef.current = { exchangeId: activeExchangeId, text };
    socket.emit("sendMessage", { exchangeId: activeExchangeId, text });
  };

  const otherUser = activeConversation?.viewerRole === "sender" ? activeConversation.receiver : activeConversation?.sender;
  const otherName = otherUser?.name || "Exchange participant";

  return (
    <div className="-mx-4 -my-7 flex min-h-[calc(100vh-4rem)] flex-col overflow-hidden bg-white sm:-mx-7 sm:-my-9 lg:-mx-10">
      <div className="border-b border-slate-200 px-4 py-5 sm:px-7 lg:px-10"><p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">Stay connected</p><h1 className="mt-1 text-2xl font-bold tracking-tight">Messages</h1></div>
      <div className="flex min-h-0 flex-1">
        <aside className={`${showChatPreview ? "hidden md:flex" : "flex"} w-full min-w-0 flex-col border-r border-slate-200 md:w-80 md:shrink-0`}>
          <div className="border-b border-slate-100 p-4"><label htmlFor="conversation-search" className="sr-only">Search conversations</label><div className="flex min-h-11 items-center gap-2.5 rounded-xl bg-slate-100 px-3"><Search size={17} className="shrink-0 text-slate-400" /><input id="conversation-search" value={conversationSearch} onChange={(event) => setConversationSearch(event.target.value)} placeholder="Search conversations" className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-slate-400" /></div></div>
          {conversationError && <div role="alert" className="m-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{conversationError}<button type="button" onClick={() => setConversationRetry((count) => count + 1)} className="ml-2 font-bold underline">Retry</button></div>}
          <div className="flex-1 overflow-y-auto">{isLoadingConversations ? <p className="p-4 text-sm text-slate-500">Loading conversations...</p> : filteredConversations.length ? filteredConversations.map((conversation) => <ConversationListItem key={conversation._id || conversation.id} conversation={conversation} active={activeExchangeId === (conversation._id || conversation.id)} onSelect={selectConversation} />) : !conversationError && <div className="p-4"><EmptyState title={conversationSearch ? "No conversations match" : "No conversations yet"} description={conversationSearch ? "Try another name or skill." : "Your exchange conversations will appear here when available."} icon={MessageCircle} /></div>}</div>
        </aside>

        <section className={`${showChatPreview ? "flex" : "hidden md:flex"} min-w-0 flex-1 flex-col`} aria-label="Chat window">
          <header className="flex min-h-[73px] items-center justify-between gap-2 border-b border-slate-100 px-3 sm:px-6"><div className="flex min-w-0 items-center gap-2 sm:gap-3"><button type="button" onClick={() => { setShowChatPreview(false); navigate("/chat", { replace: true, state: null }); }} className="min-h-11 shrink-0 rounded-lg px-2 text-sm font-semibold text-emerald-700 md:hidden">Back</button>{otherUser?.profilePicture ? <img src={otherUser.profilePicture} alt="" className="size-10 shrink-0 rounded-full object-cover" /> : <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500"><UserRound size={19} /></span>}<div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-800">{activeConversation ? otherName : "Select a conversation"}</p><p className="truncate text-xs capitalize text-slate-500">{activeConversation ? `${activeConversation.requestedSkill} · ${activeConversation.status}` : "Exchange messages stay private to participants"}</p></div></div></header>
          <div className="mx-3 mt-3 flex items-start gap-3 rounded-xl bg-emerald-700 p-4 text-white shadow-sm sm:mx-6 sm:mt-4 sm:items-center sm:gap-4 sm:p-5">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-700 sm:size-12"><Video size={21} /></span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-100 sm:text-[11px]">Online learning session</p>
              <h2 className="mt-1 text-base font-bold leading-snug sm:text-lg">Learn via Zoom or Google Meet</h2>
              <p className="mt-1 text-xs leading-5 text-emerald-50 sm:text-sm">Simply share a meeting link in this chat and start learning together.</p>
            </div>
          </div>
          {socketError && <p role="alert" className="mx-4 mt-3 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 sm:mx-6">{socketError}{!isSocketConnected && <button type="button" onClick={reconnectSocket} className="ml-2 font-bold underline">Reconnect</button>}</p>}
          <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto bg-slate-50/70 p-4 sm:p-6">{!activeConversation ? <div className="my-auto"><EmptyState title="Your chat space is ready" description="Choose an exchange conversation to view its message history." icon={MessageSquareText} /></div> : isLoadingMessages ? <p className="my-auto text-center text-sm text-slate-500">Loading messages...</p> : messageError ? <div className="my-auto text-center" role="alert"><p className="text-sm text-rose-700">{messageError}</p><button type="button" onClick={() => setMessageRetry((count) => count + 1)} className="mt-2 text-sm font-bold text-emerald-700 underline">Retry</button></div> : messages.length ? messages.map((message) => <MessageBubble key={message._id} message={message} isOwn={String(message.senderId) === String(currentUserId)} />) : <div className="my-auto"><EmptyState title="No messages yet" description="Messages for this exchange will appear here." icon={MessageSquareText} /></div>}</div>
          <form onSubmit={sendMessage} className="flex items-center gap-2 border-t border-slate-100 p-3 sm:gap-3 sm:p-5"><label htmlFor="chat-message" className="sr-only">Write a message</label><input id="chat-message" value={draftMessage} onChange={(event) => setDraftMessage(event.target.value)} disabled={!activeConversation || !isSocketConnected || isSendingMessage} maxLength={1000} placeholder={!activeConversation ? "Choose a conversation to send a message" : isSocketConnected ? "Write a message..." : "Connecting to chat..."} className="min-h-11 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-700 placeholder:text-slate-400 disabled:cursor-not-allowed sm:px-4" /><button type="submit" disabled={!activeConversation || !isSocketConnected || isSendingMessage || !draftMessage.trim()} aria-label="Send message" title={!isSocketConnected ? "Chat is disconnected" : "Send message"} className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"><Send size={17} /></button></form>
        </section>
      </div>
    </div>
  );
}

export default ChatPage;
