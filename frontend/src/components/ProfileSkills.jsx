import { useCallback, useEffect, useState } from "react";
import { Plus, Wrench } from "lucide-react";
import api from "../services/api.js";
import EmptyState from "./EmptyState.jsx";
import Modal from "./Modal.jsx";
import SkillCard from "./SkillCard.jsx";

// Ye component logged-in student ki skills backend se laata hai aur add, edit, delete karta hai.
function ProfileSkills() {
  const [skillsOffered, setSkillsOffered] = useState([]);
  const [skillsWanted, setSkillsWanted] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [modal, setModal] = useState("");
  const [skillType, setSkillType] = useState("offered");
  const [selectedSkill, setSelectedSkill] = useState(null);
  const [skillName, setSkillName] = useState("");

  // Ye function sirf skills GET request bhejta hai; api.js interceptor access token attach karta hai.
  const fetchSkills = useCallback(() => api.get("/skills"), []);

  // Backend ke response arrays ko local state me rakhne se React nayi SkillCard list render karta hai.
  const handleSkillsLoaded = useCallback((response) => {
    setErrorMessage("");
    setSkillsOffered(response.data.skillsOffered || []);
    setSkillsWanted(response.data.skillsWanted || []);
  }, []);

  // API error ka backend message dikhate hain; network fail ho toh simple fallback batate hain.
  const handleSkillsError = useCallback((error) => {
    setErrorMessage(error.response?.data?.message || "Skills load nahi ho sakin. Dobara try karein.");
  }, []);

  useEffect(() => {
    fetchSkills()
      .then(handleSkillsLoaded)
      .catch(handleSkillsError)
      .finally(() => setIsLoading(false));
  }, [fetchSkills, handleSkillsLoaded, handleSkillsError]);

  // User retry kare toh loading indicator dobara dikhakar wahi GET function chalate hain.
  const retryFetchSkills = () => {
    setIsLoading(true);
    setErrorMessage("");
    fetchSkills()
      .then(handleSkillsLoaded)
      .catch(handleSkillsError)
      .finally(() => setIsLoading(false));
  };

  // Add ya edit button selected skill aur form fields ko tayyar karta hai.
  const openSkillForm = (type, skill = null) => {
    setSkillType(type);
    setSelectedSkill(skill);
    setSkillName(skill?.name || "");
    setErrorMessage("");
    setModal(skill ? "editSkill" : "addSkill");
  };

  // Form backend ke 1-50 character name rule ko check karke sahi POST ya PATCH endpoint bhejta hai.
  const saveSkill = async (event) => {
    event.preventDefault();
    if (isSaving) return;

    const trimmedSkillName = skillName.trim();
    if (!trimmedSkillName || trimmedSkillName.length > 50) {
      setErrorMessage("Skill name 1 se 50 characters ka hona chahiye.");
      return;
    }

    setIsSaving(true);
    setErrorMessage("");

    try {
      let response;
      const arrayField = skillType === "offered" ? "skillsOffered" : "skillsWanted";

      if (selectedSkill) {
        // skillType endpoint ka type hai aur embedded _id exact skill ko pehchanta hai.
        response = await api.patch(`/skills/${skillType}/${selectedSkill._id}`, { name: trimmedSkillName });
      } else {
        // offered/wanted state se backend ka matching POST endpoint select hota hai.
        response = await api.post(`/skills/${skillType}`, { name: trimmedSkillName });
      }

      // Backend se lauti updated list React state me rakhne par SkillCard dobara render hote hain.
      if (arrayField === "skillsOffered") {
        setSkillsOffered(response.data.skillsOffered);
      } else {
        setSkillsWanted(response.data.skillsWanted);
      }

      setModal("");
      setSelectedSkill(null);
      setSkillName("");
    } catch (error) {
      setErrorMessage(error.response?.data?.message || "Skill save nahi ho saki. Dobara try karein.");
    } finally {
      setIsSaving(false);
    }
  };

  // Delete confirmation selected embedded skill ID ke saath DELETE request bhejta hai.
  const confirmDeleteSkill = async () => {
    if (isDeleting || !selectedSkill?._id) return;

    setIsDeleting(true);
    setErrorMessage("");

    try {
      const response = await api.delete(`/skills/${skillType}/${selectedSkill._id}`);

      // Sirf wahi array update hoti hai jisme deleted skill thi; doosri list preserve rehti hai.
      if (skillType === "offered") {
        setSkillsOffered(response.data.skillsOffered);
      } else {
        setSkillsWanted(response.data.skillsWanted);
      }

      setModal("");
      setSelectedSkill(null);
    } catch (error) {
      setErrorMessage(error.response?.data?.message || "Skill delete nahi ho saki. Dobara try karein.");
    } finally {
      setIsDeleting(false);
    }
  };

  // Har section apni skill list, edit/delete actions aur data na hone par empty state dikhata hai.
  const renderSkills = (skills, type, emptyTitle, emptyDescription) => {
    if (errorMessage && !modal) return null;
    if (isLoading) {
      return <p className="py-8 text-center text-sm text-slate-500">Skills load ho rahi hain...</p>;
    }

    if (!skills.length) {
      return <EmptyState title={emptyTitle} description={emptyDescription} icon={Wrench} />;
    }

    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {skills.map((skill) => (
          <SkillCard
            key={skill._id}
            skill={skill}
            type={type}
            onEdit={() => openSkillForm(type, skill)}
            onDelete={() => {
              setSkillType(type);
              setSelectedSkill(skill);
              setErrorMessage("");
              setModal("deleteSkill");
            }}
          />
        ))}
      </div>
    );
  };

  const sections = [
    {
      type: "offered",
      title: "Skills I can share",
      description: "Skills you can share with other students.",
      skills: skillsOffered,
      emptyTitle: "No shared skills yet",
      emptyDescription: "Add a skill you can share.",
    },
    {
      type: "wanted",
      title: "Skills I want to learn",
      description: "Skills you are looking for a peer to learn from.",
      skills: skillsWanted,
      emptyTitle: "No learning goals yet",
      emptyDescription: "Add a skill you want to learn.",
    },
  ];

  return (
    <>
      {errorMessage && !modal && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {errorMessage}
        </p>
      )}

      {errorMessage && !modal && !isLoading && (
        <button type="button" onClick={retryFetchSkills} className="text-sm font-semibold text-emerald-700 hover:text-emerald-800">
          Skills dobara load karein
        </button>
      )}

      <section className="grid gap-6 xl:grid-cols-2">
        {sections.map((section) => (
          <div key={section.type} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold">{section.title}</h2>
                <p className="mt-1 text-sm text-slate-500">{section.description}</p>
              </div>
              <button
                type="button"
                onClick={() => openSkillForm(section.type)}
                className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <Plus size={15} /> Add skill
              </button>
            </div>
            {renderSkills(section.skills, section.type, section.emptyTitle, section.emptyDescription)}
          </div>
        ))}
      </section>

      {(modal === "addSkill" || modal === "editSkill") && (
        <Modal
          title={modal === "editSkill" ? "Edit skill" : skillType === "offered" ? "Add a skill you can share" : "Add a skill you want to learn"}
          description="Only the skill name is needed."
          onClose={() => !isSaving && setModal("")}
        >
          <form onSubmit={saveSkill} className="space-y-4">
            <label className="block text-sm font-semibold text-slate-700">
              Skill name
              <input value={skillName} onChange={(event) => setSkillName(event.target.value)} maxLength={50} required placeholder="For example, illustration" className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 px-3.5 py-3 text-sm outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100" />
            </label>
            {errorMessage && <p role="alert" className="text-sm text-rose-700">{errorMessage}</p>}
            <div className="flex flex-wrap justify-end gap-3">
              <button type="button" disabled={isSaving} onClick={() => setModal("")} className="min-h-11 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50">Close</button>
              <button type="submit" disabled={isSaving} className="min-h-11 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:cursor-wait disabled:opacity-60">
                {isSaving ? "Saving..." : "Save skill"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {modal === "deleteSkill" && (
        <Modal
          title="Delete this skill?"
          description={`Remove “${selectedSkill?.name || "this skill"}” from ${skillType === "offered" ? "skills you share" : "skills you want to learn"}?`}
          onClose={() => !isDeleting && setModal("")}
        >
          <p className="text-sm leading-6 text-slate-600">This action removes the skill from your profile.</p>
          {errorMessage && <p role="alert" className="mt-3 text-sm text-rose-700">{errorMessage}</p>}
          <div className="mt-5 flex flex-wrap justify-end gap-3">
            <button type="button" disabled={isDeleting} onClick={() => setModal("")} className="min-h-11 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50">Keep skill</button>
            <button type="button" disabled={isDeleting} onClick={confirmDeleteSkill} className="min-h-11 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-rose-700 disabled:cursor-wait disabled:opacity-60">
              {isDeleting ? "Deleting..." : "Delete skill"}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}

export default ProfileSkills;
