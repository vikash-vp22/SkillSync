import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { SlidersHorizontal, Compass, ArrowRight, UsersRound } from "lucide-react";
import api from "../services/api.js";
import EmptyState from "../components/EmptyState.jsx";
import Modal from "../components/Modal.jsx";
import SearchUserCard from "../components/SearchUserCard.jsx";

// Ye page manual skill search karta hai aur backend se mile public student profiles dikhata hai.
function ExplorePage() {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const requestedSkill = searchParams.get("skill") || "";
  const [users, setUsers] = useState([]);
  const [searched, setSearched] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedSkillName, setSelectedSkillName] = useState("");
  const [modal, setModal] = useState("");
  const [requestMessage, setRequestMessage] = useState("");
  const [isSendingRequest, setIsSendingRequest] = useState(false);
  const [requestError, setRequestError] = useState("");
  const [requestSuccess, setRequestSuccess] = useState("");
  const activeSearchRef = useRef("");
  const searchRequestIdRef = useRef(0);

  // Dashboard header se mila skill naam is function ko deta hai, jo existing search API call karta hai.
  const searchUsers = useCallback(async (value) => {
    const searchQuery = value.trim();
    if (!searchQuery) return;
    if (activeSearchRef.current === searchQuery) return;

    activeSearchRef.current = searchQuery;
    const requestId = searchRequestIdRef.current + 1;
    searchRequestIdRef.current = requestId;
    await Promise.resolve();
    if (requestId !== searchRequestIdRef.current) return;

    setSearched(true);
    setErrorMessage("");
    setUsers([]);
    if (searchQuery.length > 50) {
      activeSearchRef.current = "";
      setIsLoading(false);
      setErrorMessage("Skill search 50 characters ya usse kam hona chahiye.");
      return;
    }

    setIsLoading(true);

    try {
      const response = await api.get("/search", { params: { skill: searchQuery } });
      if (requestId === searchRequestIdRef.current) setUsers(response.data.users);
    } catch (error) {
      if (requestId === searchRequestIdRef.current) {
        setErrorMessage(error.response?.data?.message || "Search abhi load nahi ho saki. Dobara try karein.");
      }
    } finally {
      if (requestId === searchRequestIdRef.current) {
        activeSearchRef.current = "";
        setIsLoading(false);
      }
    }
  }, []);

  // URL query ya nayi header submission par search hota hai; location.key same skill ko dobara search karne deta hai.
  useEffect(() => {
    if (!requestedSkill.trim()) return;

    let isCurrent = true;
    Promise.resolve().then(() => {
      if (isCurrent) searchUsers(requestedSkill);
    });

    return () => {
      isCurrent = false;
    };
  }, [requestedSkill, location.key, searchUsers]);

  const showRequestForm = (user) => {
    setSelectedUser(user);
    // Backend result me sirf matched offered skills aati hain; wahi exact naam request ke liye select hota hai.
    setSelectedSkillName(user.skillsOffered?.[0]?.name || "");
    setRequestMessage("");
    setRequestError("");
    setRequestSuccess("");
    setModal("request");
  };

  const sendRequest = async (event) => {
    event.preventDefault();
    const receiverId = selectedUser?._id || selectedUser?.id;
    if (!receiverId || !selectedSkillName || isSendingRequest) return;

    setIsSendingRequest(true);
    setRequestError("");
    setRequestSuccess("");

    try {
      // Selected skill ka exact naam bhejte hain, taaki partial search query request me na jaye.
      await api.post("/exchanges", {
        receiver: receiverId,
        requestedSkill: selectedSkillName,
        message: requestMessage.trim(),
      });
      setRequestSuccess("Exchange request successfully sent.");
      setModal("");
    } catch (error) {
      setRequestError(error.response?.data?.message || "Request send nahi ho saki. Dobara try karein.");
    } finally {
      setIsSendingRequest(false);
    }
  };

  return (
    <div className="space-y-8">
      <header><p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">Find a skill partner</p><h1 className="mt-1 text-3xl font-bold tracking-tight">Explore skills</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Search for a skill and discover students who offer it. Each request is a one-way peer learning exchange.</p></header>
      <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2 text-sm font-semibold text-slate-700"><SlidersHorizontal size={17} className="text-slate-500" /> Skill results</div><p className="text-xs text-slate-500">Search matches offered skills, including partial names.</p></div>

      {errorMessage && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{errorMessage}</p>}
      {requestSuccess && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{requestSuccess}</p>}
      {isLoading ? <p className="py-8 text-center text-sm text-slate-500">Searching students...</p> : users.length ? <section className="grid min-w-0 gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label="Search results">{users.map((user) => <SearchUserCard key={user.id || user._id} user={user} onPreview={(selected) => { setSelectedUser(selected); setModal("profile"); }} onRequest={showRequestForm} />)}</section> : !errorMessage && <EmptyState title={searched ? "No students found" : "Find peers who share a skill"} description={searched ? "No students currently offer a skill matching that search." : "Use the skill search in the dashboard header to find student profiles."} icon={searched ? UsersRound : Compass}>{!searched && <div className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-slate-600"><ArrowRight size={16} /> Search for a skill to get started</div>}</EmptyState>}

      <section className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-5 sm:p-6"><h2 className="font-bold text-emerald-950">How an exchange works</h2><p className="mt-2 max-w-3xl text-sm leading-6 text-emerald-900/80">Choose a peer who offers the skill you want to learn. A request costs one credit when accepted; creating a request does not deduct a credit. Both students confirm completion before the exchange is marked complete.</p></section>

      {modal === "profile" && selectedUser && <Modal title={selectedUser.name || "Member profile"} description="Public profile details returned by skill search." onClose={() => setModal("")}><div className="space-y-4">{selectedUser.profilePicture && <img src={selectedUser.profilePicture} alt={`${selectedUser.name} profile`} className="size-20 rounded-2xl object-cover" />}<p className="break-words text-sm leading-6 text-slate-600">{selectedUser.bio || "No bio shared."}</p>{selectedUser.location && <p className="text-sm text-slate-500">{selectedUser.location}</p>}<div><p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Skills offered</p><div className="flex flex-wrap gap-2">{(selectedUser.skillsOffered || []).map((skill) => <span key={skill._id || skill.name} className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">{skill.name}</span>)}</div></div><p className="text-xs text-slate-500">Email and wanted skills are not included in the current public search response.</p><button type="button" onClick={() => showRequestForm(selectedUser)} className="min-h-11 w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700">Request exchange</button></div></Modal>}

      {modal === "request" && selectedUser && <Modal title="Request a skill exchange" description={`Send a one-way learning request to ${selectedUser.name}.`} onClose={() => { if (!isSendingRequest) setModal(""); }}><form onSubmit={sendRequest} className="space-y-4"><div className="rounded-xl bg-emerald-50 p-4"><p className="text-xs font-bold uppercase tracking-wider text-emerald-800">Skill to learn</p>{selectedUser.skillsOffered.length > 1 ? <select value={selectedSkillName} onChange={(event) => setSelectedSkillName(event.target.value)} className="mt-1 w-full rounded-lg border border-emerald-200 bg-white px-3 py-2 font-semibold text-emerald-950">{selectedUser.skillsOffered.map((skill) => <option key={skill._id} value={skill.name}>{skill.name}</option>)}</select> : <p className="mt-1 break-words font-semibold text-emerald-950">{selectedSkillName}</p>}</div><label className="block text-sm font-semibold text-slate-700">Optional message<textarea value={requestMessage} onChange={(event) => setRequestMessage(event.target.value)} maxLength={500} rows={3} placeholder="Introduce yourself to your peer" className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-3 text-sm outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100" /></label><p className="text-xs leading-5 text-slate-500">One credit is reserved only if your skill partner accepts. Creating the request does not deduct a credit.</p>{requestError && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{requestError}</p>}<div className="flex flex-wrap justify-end gap-3"><button type="button" disabled={isSendingRequest} onClick={() => setModal("")} className="min-h-11 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50">Close</button><button type="submit" disabled={isSendingRequest || !selectedSkillName} className="min-h-11 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500">{isSendingRequest ? "Sending..." : "Send request"}</button></div></form></Modal>}
    </div>
  );
}

export default ExplorePage;
