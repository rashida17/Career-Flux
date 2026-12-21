import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  UserX,
  X,
} from "lucide-react";
import CandidateCard from "../components/CandidateCard";
import CandidateFilterSelect from "../components/CandidateFilterSelect";
import CandidateInvitationModal from "../components/CandidateInvitationModal";
import LiveCount from "../components/LiveCount";
import { api } from "../api/client";

const ROLE_OPTIONS = [
  "Frontend Developer (TypeScript)",
  "MERN Stack Developer",
  "UI/UX Product Designer",
  "Data Analyst",
];

const EXP_OPTIONS = [
  { value: "Fresh Graduate", label: "Fresh Graduate / Entry Level" },
  { value: "1-2 years", label: "1 - 2 Years" },
  { value: "3-5 years", label: "3 - 5 Years" },
  { value: "5+ years", label: "5+ Years" },
];

const LOCATION_OPTIONS = [
  "Remote",
  "Karachi, Pakistan",
  "Lahore, Pakistan",
  "Islamabad, Pakistan",
];

export default function SearchCandidates({ onViewProfile }) {
  const [candidates, setCandidates] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(false);

  const [query, setQuery] = useState("");
  const [role, setRole] = useState("");
  const [exp, setExp] = useState("");
  const [loc, setLoc] = useState("");
  const [skills, setSkills] = useState([]);
  const [skillInput, setSkillInput] = useState("");

  const [showAiWarning, setShowAiWarning] = useState(false);
  const [inviteTarget, setInviteTarget] = useState(null);
  const [toast, setToast] = useState("");

  const notify = (message) => setToast(message);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  const hasSearchCriteria =
    Boolean(query.trim()) || Boolean(role) || Boolean(exp) || Boolean(loc) || skills.length > 0;

  /* Fetch from backend (debounced) when a search or filter changes */
  useEffect(() => {
    if (!hasSearchCriteria) {
      setCandidates([]);
      setTotal(0);
      setPages(1);
      setLoading(false);
      return undefined;
    }

    const params = new URLSearchParams({ page });
    if (query.trim()) params.set("q", query.trim());
    if (role) params.set("role", role);
    if (exp) params.set("exp", exp);
    if (loc) params.set("location", loc);
    if (skills.length) params.set("skills", skills.join(","));

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        const data = await api(`/employer/candidates?${params}`, {
          signal: controller.signal,
        });
        setCandidates(data.candidates);
        setTotal(data.total);
        setPages(data.pages);
      } catch (e) {
        if (e.name !== "AbortError") notify(e.message || "Failed to load candidates.");
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, role, exp, loc, skills, page, hasSearchCriteria]);

  /* Any filter change goes back to page 1 */
  const manual = (setter) => (value) => {
    setter(value);
    setPage(1);
    setShowAiWarning(false);
  };

  const addSkill = () => {
    const value = skillInput.trim();
    if (!value || skills.some((s) => s.toLowerCase() === value.toLowerCase())) return;
    manual(setSkills)([...skills, value]);
    setSkillInput("");
  };

  const removeSkill = (skill) => manual(setSkills)(skills.filter((s) => s !== skill));

  const resetFilters = () => {
    setQuery("");
    setRole("");
    setExp("");
    setLoc("");
    setSkills([]);
    setSkillInput("");
    setShowAiWarning(false);
    setPage(1);
    notify("All search filters were reset.");
  };

  /* AI: validation stays, real feature comes later */
  const runAiSuggestions = () => {
    if (!role || !exp || !loc) {
      setShowAiWarning(true);
      return;
    }
    setShowAiWarning(false);
    notify("AI candidate suggestions are coming soon.");
  };

  /* Errors are thrown so the modal can display them */
  const sendInvitation = async ({ candidate, job, deadline, note }) => {
    const response = await api("/employer/invitations", {
      method: "POST",
      body: { candidateId: candidate.id, jobId: job, deadline, note },
    });

    const sentJobId = response.invitation?.job?.toString?.() || job;
    const sentInvitation = { jobId: sentJobId, status: "pending" };
    setCandidates((current) =>
      current.map((c) => c.id === candidate.id
        ? {
            ...c,
            status: "pending",
            invitations: [...(c.invitations || []).filter((i) => i.jobId !== sentJobId), sentInvitation],
            invitedJobIds: [...new Set([...(c.invitedJobIds || []), sentJobId])],
          }
        : c),
    );
    setInviteTarget(null);
    notify(`Invitation sent to ${candidate.email}. Response deadline: ${deadline}.`);
  };

  const openProfile = (candidate) => {
    if (onViewProfile) onViewProfile(candidate);
    else notify("Candidate profile is not attached yet.");
  };

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
            Search Candidates
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Find job seekers by skills and experience, or use AI matching for your open jobs.
          </p>
        </div>

      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)]">
        {/* Search and candidate cards */}
        <div className="min-w-0 space-y-4">
          <div className="flex w-full items-center gap-2 rounded-2xl border border-stone-200 bg-white p-2 shadow-sm">
            <div className="flex flex-1 items-center rounded-xl border border-stone-200 bg-cream px-4 py-2.5 transition focus-within:border-brand-500 focus-within:bg-white">
              <Search size={16} className="mr-2 shrink-0 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => manual(setQuery)(e.target.value)}
                placeholder="Job title, skills, or candidate name..."
                className="w-full bg-transparent text-xs font-semibold text-slate-800 outline-none placeholder:text-slate-400"
              />
            </div>
            <button
              type="button"
              title="Search candidates"
              aria-label="Search candidates"
              onClick={() => notify(hasSearchCriteria ? `Found ${total} candidates.` : "Enter a search or select a filter.")}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-500 text-white transition hover:bg-brand-600"
            >
              <Search size={16} />
            </button>
          </div>

          {hasSearchCriteria && (
            <div className="flex items-center justify-between px-1">
              <LiveCount>Candidate Results ({total})</LiveCount>
              <button type="button" onClick={resetFilters} className="text-xs font-bold text-brand-500 hover:underline">
                Reset Filters
              </button>
            </div>
          )}
          {!hasSearchCriteria ? (
            <div className="rounded-2xl border border-dashed border-stone-200 bg-white p-8 text-center">
              <p className="text-sm font-bold text-slate-700">Search for candidates</p>
              <p className="mt-1 text-xs text-slate-400">
                Enter a keyword or choose a filter to view candidate cards.
              </p>
            </div>
          ) : loading && candidates.length === 0 ? (
            <p className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-xs text-slate-400 shadow-sm">
              Loading candidates...
            </p>
          ) : candidates.length === 0 ? (
            <div className="space-y-2 rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-sm">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
                <UserX size={18} />
              </div>
              <h3 className="text-sm font-bold text-slate-900">No candidates match your query</h3>
              <p className="text-xs text-slate-400">
                Try adjusting your keyword search or clearing the filters.
              </p>
            </div>
          ) : (
            <div className={`space-y-3 transition-opacity ${loading ? "opacity-60" : ""}`}>
              {candidates.map((candidate) => (
                <CandidateCard
                  key={candidate.id}
                  candidate={candidate}
                  requiredSkills={skills}
                  onOpen={openProfile}
                  onInvite={setInviteTarget}
                />
              ))}
            </div>
          )}

          {hasSearchCriteria && pages > 1 && (
            <div className="flex items-center justify-center gap-3 text-xs font-bold">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded-xl bg-stone-100 px-4 py-2 text-slate-700 transition hover:bg-stone-200 disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-slate-500">
                Page {page} of {pages}
              </span>
              <button
                type="button"
                disabled={page >= pages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-xl bg-stone-100 px-4 py-2 text-slate-700 transition hover:bg-stone-200 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </div>

        {/* Filters card */}
        <aside className="lg:sticky lg:top-4">
          <div className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Browse By / Filters</h3>
                <p className="text-[10px] text-slate-400">
                  Optional for search, required for AI engine
                </p>
              </div>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
                <SlidersHorizontal size={15} />
              </div>
            </div>

            {showAiWarning && (
              <div
                role="alert"
                className="space-y-1 rounded-xl border border-brand-200 bg-brand-50 p-3 text-brand-700"
              >
                <div className="flex items-center gap-1.5 text-[11px] font-bold">
                  <AlertCircle size={14} />
                  Selection required for AI matching
                </div>
                <p className="text-[10px] leading-4 text-brand-600">
                  Select a Target Role, Experience and Location to get AI recommendations.
                </p>
              </div>
            )}

            <CandidateFilterSelect
              label="Target Role"
              value={role}
              onChange={manual(setRole)}
              placeholder="Select Target Role..."
              options={ROLE_OPTIONS}
            />
            <CandidateFilterSelect
              label="Minimum Experience"
              value={exp}
              onChange={manual(setExp)}
              placeholder="Select Minimum Experience..."
              options={EXP_OPTIONS}
            />
            <CandidateFilterSelect
              label="Location Preference"
              value={loc}
              onChange={manual(setLoc)}
              placeholder="Select Location..."
              options={LOCATION_OPTIONS}
            />

            {/* Required skills */}
            <div className="space-y-2 border-t border-slate-100 pt-3">
              <label className="block text-xs font-bold text-slate-700">Required Skills</label>
              <div className="relative">
                <input
                  type="text"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addSkill();
                    }
                  }}
                  placeholder="e.g. Next.js, GraphQL"
                  className="w-full rounded-xl border border-stone-200 bg-cream py-2.5 pl-3 pr-12 text-xs font-medium text-slate-800 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                />
                <button
                  type="button"
                  onClick={addSkill}
                  aria-label="Add skill"
                  title="Add skill"
                  className="group absolute right-1 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center overflow-hidden rounded-lg bg-brand-500 text-white transition-all duration-200 hover:w-[4.25rem] hover:bg-brand-600 focus-visible:w-[4.25rem] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300"
                >
                  <Plus size={12} />
                  <span className="max-w-0 overflow-hidden whitespace-nowrap text-xs font-bold opacity-0 transition-all duration-200 group-hover:ml-1 group-hover:max-w-8 group-hover:opacity-100 group-focus-visible:ml-1 group-focus-visible:max-w-8 group-focus-visible:opacity-100">
                    Add
                  </span>
                </button>
              </div>

              {skills.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {skills.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1 text-[11px] font-bold text-brand-700"
                    >
                      {skill}
                      <button
                        type="button"
                        onClick={() => removeSkill(skill)}
                        aria-label={`Remove ${skill}`}
                        className="text-brand-400 transition hover:text-brand-700"
                      >
                        <X size={11} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={runAiSuggestions}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-500 px-4 py-3 text-xs font-bold text-white transition hover:bg-brand-600"
              >
                <Sparkles size={14} />
                Get AI Candidate Suggestions
              </button>
            </div>
          </div>
        </aside>
      </div>

      {inviteTarget && (
        <CandidateInvitationModal
          candidate={inviteTarget}
          onClose={() => setInviteTarget(null)}
          onSend={sendInvitation}
        />
      )}

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-brand-800 px-4 py-3 text-xs text-white shadow-floating"
        >
          <CheckCircle2 size={15} className="text-brand-200" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}