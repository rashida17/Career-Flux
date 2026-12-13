import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useOutletContext } from "react-router-dom";
import {
  Plus,
  Trash2,
  Sparkles,
  BadgeCheck,
  AlertCircle,
  ExternalLink,
  X,
  Award,
  Folder,
  Target,
  CheckCircle2,
  Loader2,
  Compass,
  Link2,
  UploadCloud,
  Layers,
  BarChart3,
  Calendar,
  FileCheck2,
  Search,
} from "lucide-react";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

const LEVELS = ["Beginner", "Intermediate", "Advanced"];
const EVIDENCE_TYPES = ["Project", "Certificate"];
const FILE_ACCEPT = "application/pdf,image/png,image/jpeg";
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const SUGGESTED_ROLES = [
  "Frontend Developer",
  "Full Stack Developer",
  "Backend Developer",
  "UI/UX Designer",
];

const ROLE_CATALOG = [
  {
    keys: [
      "frontend",
      "front end",
      "front-end",
      "react developer",
      "web developer",
    ],
    title: "Frontend Developer",
    skills: [
      { name: "HTML", reason: "Foundation of every web interface" },
      { name: "CSS", reason: "Layout and responsive design" },
      { name: "JavaScript", reason: "Core language of frontend work" },
      { name: "React", reason: "Most requested frontend library" },
      { name: "Tailwind CSS", reason: "Popular utility-first styling" },
      { name: "TypeScript", reason: "Widely required in frontend listings" },
      { name: "Next.js", reason: "Popular React framework" },
      { name: "Testing (Jest)", reason: "Expected by quality-focused teams" },
      { name: "Git", reason: "Core tool for collaboration" },
    ],
  },
  {
    keys: ["backend", "back end", "back-end", "node", "api developer"],
    title: "Backend Developer",
    skills: [
      { name: "Node.js", reason: "Common runtime for backend services" },
      { name: "Express", reason: "Standard framework for Node APIs" },
      { name: "SQL", reason: "Relational database querying" },
      { name: "PostgreSQL", reason: "Widely used production database" },
      { name: "REST APIs", reason: "Core of backend development" },
      { name: "Authentication (JWT)", reason: "Required for secure apps" },
      { name: "Git", reason: "Core tool for collaboration" },
    ],
  },
  {
    keys: ["full stack", "fullstack", "full-stack"],
    title: "Full Stack Developer",
    skills: [
      { name: "HTML", reason: "Foundation of every web interface" },
      { name: "JavaScript", reason: "Used on frontend and backend" },
      { name: "React", reason: "Most requested frontend library" },
      { name: "Node.js", reason: "Common backend runtime" },
      { name: "SQL", reason: "Relational databases" },
      { name: "REST APIs", reason: "Connects frontend and backend" },
      { name: "Git", reason: "Core tool for collaboration" },
    ],
  },
  {
    keys: ["data analyst", "data analysis", "analyst"],
    title: "Data Analyst",
    skills: [
      { name: "SQL", reason: "Primary tool for querying data" },
      { name: "Excel", reason: "Common for quick analysis" },
      { name: "Python", reason: "Data cleaning and analysis" },
      { name: "Power BI", reason: "Popular dashboard tool" },
      { name: "Statistics", reason: "Interpreting data correctly" },
    ],
  },
  {
    keys: ["ui", "ux", "designer", "design"],
    title: "UI/UX Designer",
    skills: [
      { name: "Figma", reason: "Industry-standard design tool" },
      { name: "Wireframing", reason: "Plans layouts before design" },
      { name: "Prototyping", reason: "Tests ideas before development" },
      { name: "User Research", reason: "Grounds design in real needs" },
      { name: "Design Systems", reason: "Keeps interfaces consistent" },
    ],
  },
];

const mockAiMatch = (role) => {
  const q = role.trim().toLowerCase();
  const found = ROLE_CATALOG.find((r) => r.keys.some((k) => q.includes(k)));
  return new Promise((resolve) =>
    setTimeout(
      () =>
        resolve(
          found
            ? { roleTitle: found.title, requiredSkills: found.skills }
            : { roleTitle: null, requiredSkills: [] }
        ),
      650
    )
  );
};

const getAuthToken = () =>
  localStorage.getItem("careerFluxToken") ||
  sessionStorage.getItem("careerFluxToken") ||
  localStorage.getItem("token") ||
  sessionStorage.getItem("token");

const authHeaders = (extra = {}) => {
  const token = getAuthToken();
  return { ...extra, ...(token ? { Authorization: `Bearer ${token}` } : {}) };
};

const fileToBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

const fmtDate = (d) =>
  new Date(d).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const isProofied = (s) => (s?.evidence?.length || 0) > 0;

const formatSkillTitle = (name = "") => {
  const t = name.trim();
  if (!t) return "";
  if (t.toLowerCase() === "html") return "HTML";
  if (t.toLowerCase() === "css") return "CSS";
  return t;
};

const isValidHttpUrl = (val = "") => {
  try {
    const parsed = new URL(val.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
};

const openProofItem = (ev) => {
  const link = ev?.proof_link;
  if (!link) return;

  if (link.startsWith("data:")) {
    try {
      const [header, base64Data] = link.split(",");
      const mimeType =
        header.match(/data:(.*?);base64/)?.[1] || "application/octet-stream";
      const bytes = Uint8Array.from(atob(base64Data), (c) => c.charCodeAt(0));
      const blobUrl = URL.createObjectURL(new Blob([bytes], { type: mimeType }));
      window.open(blobUrl, "_blank", "noopener,noreferrer");
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
      return;
    } catch (err) {
      console.error("Failed to open Base64 proof:", err);
    }
  }

  window.open(link, "_blank", "noopener,noreferrer");
};

function IconButton({ label, children, className = "", ...rest }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...rest}
      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-stone-400 transition-colors hover:bg-[#fdf4f2] hover:text-[#c84b31] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c84b31] ${className}`}
    >
      {children}
    </button>
  );
}

function SearchInputBar({
  value,
  onChange,
  onClear,
  onSubmit,
  placeholder,
  ariaLabel,
  submitLabel,
  loading = false,
  error = "",
}) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit?.();
      }}
      className="w-full"
    >
      <div className="flex items-center gap-2">
        <div
          className={`flex h-11 flex-1 items-center gap-2.5 rounded-xl border bg-[#faf8f5] px-3.5 transition-all focus-within:bg-white focus-within:ring-4 focus-within:ring-[#c84b31]/10 ${
            error
              ? "border-red-400 focus-within:border-red-500"
              : "border-stone-200/90 focus-within:border-[#c84b31]"
          }`}
        >
          <Search
            size={16}
            className="shrink-0 text-[#c84b31]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            aria-label={ariaLabel}
            className="min-w-0 flex-1 bg-transparent text-sm font-medium text-slate-800 outline-none placeholder:text-stone-400"
          />
          {value && (
            <button
              type="button"
              onClick={onClear}
              aria-label={`Clear ${ariaLabel.toLowerCase()}`}
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-stone-400 transition-colors hover:bg-stone-200/70 hover:text-slate-700"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          aria-label={submitLabel}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#c84b31] text-white shadow-xs transition-colors hover:bg-[#b03f28] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c84b31] disabled:opacity-60"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Search className="h-4 w-4" />
          )}
        </button>
      </div>

      {error && (
        <p className="mt-1.5 text-xs font-semibold text-red-600">{error}</p>
      )}
    </form>
  );
}

function Modal({ open, onClose, children, maxWidth = "max-w-md" }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`relative max-h-[90vh] w-full ${maxWidth} overflow-y-auto rounded-2xl border border-stone-200/80 bg-white shadow-2xl`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-lg text-stone-400 transition-colors hover:bg-stone-100 hover:text-slate-700"
        >
          <X size={18} />
        </button>
        {children}
      </div>
    </div>
  );
}

function AddProofModal({ skill, onClose, onSave }) {
  const [title, setTitle] = useState("");
  const [type, setType] = useState("Project");
  const [mode, setMode] = useState("link");
  const [link, setLink] = useState("");
  const [file, setFile] = useState(null);
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const titleInputRef = useRef(null);

  useEffect(() => {
    if (!skill) return;
    setTitle("");
    setType("Project");
    setMode("link");
    setLink("");
    setFile(null);
    setDescription("");
    setError("");
    setSaving(false);
    setTimeout(() => titleInputRef.current?.focus(), 30);
  }, [skill]);

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0] || null;
    if (!selected) return setFile(null);
    if (selected.size > MAX_FILE_BYTES) {
      setError("File must be 5 MB or smaller.");
      setFile(null);
      return;
    }
    setError("");
    setFile(selected);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 3) {
      return setError("Enter a proof title (at least 3 characters).");
    }
    if (mode === "link" && !isValidHttpUrl(link)) {
      return setError("Enter a valid URL starting with http:// or https://.");
    }
    if (mode === "file" && !file) {
      return setError("Please select a PDF, PNG, or JPG file.");
    }

    setError("");
    setSaving(true);
    const ok = await onSave({
      evidence_title: trimmedTitle,
      evidence_type: type,
      proof_link: mode === "link" ? link.trim() : "",
      proof_file: mode === "file" ? file : null,
      description: description.trim(),
      mode,
    });
    setSaving(false);
    if (ok) onClose();
  };

  return (
    <Modal
      open={Boolean(skill)}
      onClose={() => !saving && onClose()}
      maxWidth="max-w-md"
    >
      {skill && (
        <form onSubmit={handleSubmit} className="p-6 sm:p-7">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#c84b31]/20 bg-[#fdf4f2] text-[#c84b31]">
              <Plus size={18} />
            </span>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900">
                Add Proof
              </h2>
              <p className="text-xs text-stone-500">
                Attach proof for {formatSkillTitle(skill.skill_name)}.
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="modal-proof-title"
                className="block text-xs font-bold uppercase tracking-wider text-stone-600"
              >
                Proof Title
              </label>
              <input
                ref={titleInputRef}
                id="modal-proof-title"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setError("");
                }}
                placeholder="e.g., Portfolio Website or React Certificate"
                className="mt-1.5 h-11 w-full rounded-xl border border-stone-200 bg-[#faf8f5] px-3.5 text-sm font-medium text-slate-900 outline-none transition-all placeholder:text-stone-400 focus:border-[#c84b31] focus:bg-white focus:ring-4 focus:ring-[#c84b31]/10"
              />
            </div>

            <div>
              <span className="block text-xs font-bold uppercase tracking-wider text-stone-600">
                Proof Type
              </span>
              <div
                role="radiogroup"
                aria-label="Proof type"
                className="mt-1.5 grid grid-cols-2 gap-2"
              >
                {EVIDENCE_TYPES.map((evType) => {
                  const selected = type === evType;
                  const TypeIcon = evType === "Certificate" ? Award : Folder;
                  return (
                    <button
                      key={evType}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setType(evType)}
                      className={`flex h-10 items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c84b31] ${
                        selected
                          ? "border-[#c84b31] bg-[#fdf4f2] text-[#c84b31] ring-2 ring-[#c84b31]/15"
                          : "border-stone-200 bg-[#faf8f5] text-slate-700 hover:border-stone-300 hover:bg-white"
                      }`}
                    >
                      <TypeIcon size={13} aria-hidden="true" />
                      <span>{evType}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="block text-xs font-bold uppercase tracking-wider text-stone-600">
                Proof Source
              </span>
              <div className="mt-1.5 space-y-2.5">
                <div
                  role="tablist"
                  aria-label="Proof source mode"
                  className="grid grid-cols-2 rounded-xl border border-stone-200/80 bg-[#faf8f5] p-1"
                >
                  {[
                    { key: "link", label: "Web Link", icon: Link2 },
                    { key: "file", label: "Upload File", icon: UploadCloud },
                  ].map(({ key, label, icon: Icon }) => (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={mode === key}
                      onClick={() => {
                        setMode(key);
                        setError("");
                      }}
                      className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c84b31] ${
                        mode === key
                          ? "bg-white text-[#c84b31] shadow-xs"
                          : "text-stone-600 hover:text-slate-900"
                      }`}
                    >
                      <Icon size={14} aria-hidden="true" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>

                {mode === "link" ? (
                  <input
                    type="url"
                    value={link}
                    onChange={(e) => {
                      setLink(e.target.value);
                      setError("");
                    }}
                    placeholder="https://github.com/username/project"
                    aria-label="Proof link"
                    className="h-11 w-full rounded-xl border border-stone-200 bg-[#faf8f5] px-3.5 text-sm font-medium text-slate-900 outline-none transition-all placeholder:text-stone-400 focus:border-[#c84b31] focus:bg-white focus:ring-4 focus:ring-[#c84b31]/10"
                  />
                ) : (
                  <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-stone-300 bg-[#faf8f5] px-4 py-3 text-center transition-colors hover:border-[#c84b31]/60 hover:bg-white">
                    <UploadCloud size={18} className="text-[#c84b31]" />
                    <span className="mt-1 text-xs font-bold text-slate-800">
                      {file ? file.name : "Choose PDF, PNG, or JPG (max 5 MB)"}
                    </span>
                    <input
                      type="file"
                      accept={FILE_ACCEPT}
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                  </label>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="modal-proof-desc"
                className="block text-xs font-bold uppercase tracking-wider text-stone-600"
              >
                Description{" "}
                <span className="font-medium normal-case text-stone-400">
                  (optional)
                </span>
              </label>
              <textarea
                id="modal-proof-desc"
                rows={2}
                maxLength={300}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Briefly describe what you built or earned..."
                className="mt-1.5 w-full rounded-xl border border-stone-200 bg-[#faf8f5] px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none transition-all placeholder:text-stone-400 focus:border-[#c84b31] focus:bg-white focus:ring-4 focus:ring-[#c84b31]/10"
              />
            </div>

            {error && (
              <p className="text-xs font-semibold text-red-600">{error}</p>
            )}
          </div>

          <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-stone-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="h-10 rounded-xl px-4 text-sm font-bold text-stone-600 transition-colors hover:bg-[#faf8f5] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#c84b31] px-5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#b03f28] disabled:opacity-60"
            >
              {saving ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Plus size={15} />
                  <span>Save Proof</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}

function SelectedSkillDetail({
  skill,
  onAddProof,
  onRemoveSkill,
  onRemoveProof,
}) {
  const proofied = isProofied(skill);
  const count = skill.evidence?.length || 0;
  const displayTitle = formatSkillTitle(skill.skill_name);

  return (
    <div className="mt-5 rounded-2xl border border-stone-200/85 bg-white p-5 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
          <h2 className="truncate text-lg font-extrabold tracking-tight text-slate-900">
            {displayTitle}
          </h2>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
              proofied
                ? "bg-emerald-50 text-emerald-700"
                : "bg-amber-50 text-amber-700"
            }`}
          >
            {proofied ? (
              <>
                <BadgeCheck size={12} aria-hidden="true" />
                <span>Verified</span>
              </>
            ) : (
              <>
                <AlertCircle size={12} aria-hidden="true" />
                <span>Needs proof</span>
              </>
            )}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onAddProof}
            className="inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-lg border border-[#c84b31]/20 bg-[#fdf4f2] px-3 text-xs font-semibold text-[#c84b31] transition-colors hover:bg-[#c84b31] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c84b31]"
          >
            <Plus size={13} aria-hidden="true" />
            <span>Add proof</span>
          </button>

          <IconButton label={`Remove ${displayTitle}`} onClick={onRemoveSkill}>
            <Trash2 size={14} />
          </IconButton>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-1 divide-y divide-stone-200/70 rounded-xl border border-stone-200/70 bg-[#faf8f5] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="px-4 py-3">
          <dt className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-stone-500">
            <BarChart3 size={12} className="text-[#c84b31]" aria-hidden="true" />
            <span>Proficiency</span>
          </dt>
          <dd className="mt-1 text-sm font-bold text-slate-900">
            {skill.proficiency_level}
          </dd>
        </div>

        <div className="px-4 py-3">
          <dt className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-stone-500">
            <Calendar size={12} className="text-[#c84b31]" aria-hidden="true" />
            <span>Added On</span>
          </dt>
          <dd className="mt-1 text-sm font-bold text-slate-900">
            {fmtDate(skill.added_date || skill.createdAt || Date.now())}
          </dd>
        </div>

        <div className="px-4 py-3">
          <dt className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-stone-500">
            <FileCheck2
              size={12}
              className="text-[#c84b31]"
              aria-hidden="true"
            />
            <span>Proofs</span>
          </dt>
          <dd
            className={`mt-1 text-sm font-bold ${
              proofied ? "text-emerald-700" : "text-amber-700"
            }`}
          >
            {proofied ? `${count} ${count === 1 ? "proof" : "proofs"}` : "None yet"}
          </dd>
        </div>
      </dl>

      <div className="mt-4">
        <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-stone-500">
          Proof of Work ({count})
        </p>

        {count === 0 ? (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-stone-200 bg-[#faf8f5]/60 px-4 py-3 text-xs text-stone-500">
            <span>Attach a project link or certificate to verify this skill.</span>
            <button
              type="button"
              onClick={onAddProof}
              className="shrink-0 font-semibold text-[#c84b31] hover:underline"
            >
              + Add now
            </button>
          </div>
        ) : (
          <ul className="space-y-2">
            {skill.evidence.map((ev) => {
              const isCert = ev.evidence_type === "Certificate";
              return (
                <li
                  key={ev._id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-stone-200/75 bg-[#faf8f5]/70 px-3.5 py-2.5 transition-colors hover:border-stone-300 hover:bg-white"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                        isCert
                          ? "bg-[#fdf4f2] text-[#c84b31]"
                          : "bg-white text-slate-600 ring-1 ring-inset ring-stone-200/80"
                      }`}
                    >
                      {isCert ? <Award size={15} /> : <Folder size={15} />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {ev.evidence_title}
                        </p>
                        <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600">
                          {ev.evidence_type}
                        </span>
                      </div>
                      {ev.description && (
                        <p className="mt-0.5 truncate text-xs text-stone-500">
                          {ev.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openProofItem(ev)}
                      className="inline-flex max-w-[170px] items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-xs font-semibold text-[#c84b31] ring-1 ring-inset ring-stone-200/80 transition-colors hover:bg-[#fdf4f2] hover:ring-[#c84b31]/30"
                    >
                      <span className="truncate">
                        {ev.file_name || "View link"}
                      </span>
                      <ExternalLink size={12} className="shrink-0" />
                    </button>
                    <IconButton
                      label="Delete proof"
                      onClick={() => onRemoveProof(ev._id)}
                    >
                      <Trash2 size={14} />
                    </IconButton>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

export default function JobSeekerSkillsForm({
  initialTargetRole = "",
  focusSkillId = null,
  onNavigate: propOnNavigate,
  onTargetRoleChange,
  onGenerateRoadmap,
}) {
  const outlet = useOutletContext() || {};
  const onNavigate = propOnNavigate || outlet.onNavigate;

  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [skillQuery, setSkillQuery] = useState("");
  const [selectedId, setSelectedId] = useState(focusSkillId || null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [skillName, setSkillName] = useState("");
  const [proficiencyLevel, setProficiencyLevel] = useState("Intermediate");
  const [addError, setAddError] = useState("");
  const [savingSkill, setSavingSkill] = useState(false);

  const [proofFor, setProofFor] = useState(focusSkillId);
  const [confirm, setConfirm] = useState(null);
  const [toast, setToast] = useState("");

  const [roleInput, setRoleInput] = useState(initialTargetRole);
  const [roleError, setRoleError] = useState("");
  const [aiStatus, setAiStatus] = useState("idle");
  const [aiResult, setAiResult] = useState({
    roleTitle: null,
    requiredSkills: [],
  });

  const searchId = useRef(0);
  const toastTimer = useRef(null);
  const skillNameInputRef = useRef(null);
  const onRoleChangeRef = useRef(onTargetRoleChange);
  onRoleChangeRef.current = onTargetRoleChange;

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  useEffect(() => {
    if (showAddModal) {
      setTimeout(() => skillNameInputRef.current?.focus(), 30);
    }
  }, [showAddModal]);

  const notify = useCallback((msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 3000);
  }, []);

  const openAddSkillModal = () => {
    setSkillName("");
    setProficiencyLevel("Intermediate");
    setAddError("");
    setShowAddModal(true);
  };

  const runSearch = useCallback(async (role) => {
    const value = (role || "").trim();
    if (value.length < 3) {
      return setRoleError("Enter a job role (at least 3 characters).");
    }
    setRoleInput(value);
    setRoleError("");
    setAiStatus("loading");
    const myId = ++searchId.current;
    try {
      const res = await mockAiMatch(value);
      if (myId !== searchId.current) return;
      setAiResult(res);
      setAiStatus(res.roleTitle ? "done" : "unknown");
      if (res.roleTitle) onRoleChangeRef.current?.(res.roleTitle);
    } catch {
      if (myId === searchId.current) setAiStatus("error");
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/jobseeker/skills`, {
          headers: authHeaders(),
        });
        const data = await res.json();
        if (active && res.ok && Array.isArray(data.skills)) {
          setSkills(data.skills);
          if (data.skills.length > 0) {
            setSelectedId((prev) => prev ?? data.skills[0]._id);
          }
        }
      } catch (err) {
        console.error("Failed to fetch skills:", err);
      } finally {
        if (active) setLoading(false);
      }
    })();

    if (initialTargetRole) runSearch(initialTargetRole);
    return () => {
      active = false;
    };
  }, [initialTargetRole, runSearch]);

  const clearRoleSearch = () => {
    searchId.current++;
    setRoleInput("");
    setRoleError("");
    setAiStatus("idle");
    setAiResult({ roleTitle: null, requiredSkills: [] });
  };

  const total = skills.length;
  const proofiedCount = skills.filter(isProofied).length;
  const needsProof = total - proofiedCount;

  const haveSet = useMemo(
    () => new Set(skills.map((s) => s.skill_name.toLowerCase())),
    [skills]
  );

  const matched = useMemo(
    () => aiResult.requiredSkills.filter((r) => haveSet.has(r.name.toLowerCase())),
    [aiResult, haveSet]
  );

  const missing = useMemo(
    () =>
      aiResult.requiredSkills.filter((r) => !haveSet.has(r.name.toLowerCase())),
    [aiResult, haveSet]
  );

  const requiredTotal = aiResult.requiredSkills.length;
  const matchPct = requiredTotal
    ? Math.round((matched.length / requiredTotal) * 100)
    : 0;

  const visibleSkills = useMemo(() => {
    const q = skillQuery.trim().toLowerCase();
    return skills.filter((s) => {
      if (filter === "proofied" && !isProofied(s)) return false;
      if (filter === "needs" && isProofied(s)) return false;
      if (!q) return true;
      return (
        s.skill_name.toLowerCase().includes(q) ||
        (s.proficiency_level || "").toLowerCase().includes(q) ||
        (s.evidence || []).some((ev) =>
          (ev.evidence_title || "").toLowerCase().includes(q)
        )
      );
    });
  }, [skills, filter, skillQuery]);

  const activeSkill =
    visibleSkills.find((s) => s._id === selectedId) || visibleSkills[0] || null;

  const proofSkill = skills.find((s) => s._id === proofFor);

  const addSkill = async (values, isAi = false) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/jobseeker/skills`, {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          skill_name: values.skill_name.trim(),
          proficiency_level: values.proficiency_level || "Beginner",
          is_ai_suggested: isAi,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to add skill");

      const created = data.skill || data;
      setSkills((prev) => [created, ...prev]);
      if (created?._id) setSelectedId(created._id);
      
      return true;
    } catch (err) {
      notify(err.message || "Failed to add skill.");
      return false;
    }
  };

  const handleModalAddSubmit = async (e) => {
    e.preventDefault();
    const trimmed = skillName.trim();
    if (trimmed.length < 2) {
      return setAddError("Enter a skill name (at least 2 characters).");
    }
    if (skills.some((s) => s.skill_name.toLowerCase() === trimmed.toLowerCase())) {
      return setAddError("You have already added this skill.");
    }
    setAddError("");
    setSavingSkill(true);
    const ok = await addSkill(
      { skill_name: trimmed, proficiency_level: proficiencyLevel },
      false
    );
    setSavingSkill(false);
    if (ok) {
      setSkillName("");
      setProficiencyLevel("Intermediate");
      setShowAddModal(false);
    }
  };

  const addProof = async (values) => {
    if (!proofFor) return false;
    try {
      const file = values.mode === "file" ? values.proof_file : null;
      const base64File = file ? await fileToBase64(file) : null;

      const res = await fetch(
        `${API_BASE_URL}/api/jobseeker/skills/${proofFor}/evidence`,
        {
          method: "POST",
          headers: authHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify({
            evidence_title: values.evidence_title,
            evidence_type: values.evidence_type,
            description: values.description,
            proof_link: base64File || values.proof_link,
            file_name: file ? file.name : null,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to add proof");

      if (data.skill) {
        setSkills((prev) =>
          prev.map((s) => (s._id === proofFor ? data.skill : s))
        );
      }
      setSelectedId(proofFor);
      setProofFor(null);
      notify("Proof added. Skill marked as proofied.");
      return true;
    } catch (err) {
      notify(err.message || "Failed to add proof.");
      return false;
    }
  };

  const doConfirm = async () => {
    if (!confirm) return;
    try {
      const url =
        confirm.type === "skill"
          ? `${API_BASE_URL}/api/jobseeker/skills/${confirm.skillId}`
          : `${API_BASE_URL}/api/jobseeker/skills/${confirm.skillId}/evidence/${confirm.evidenceId}`;

      const res = await fetch(url, {
        method: "DELETE",
        headers: authHeaders(),
      });
      if (!res.ok) throw new Error("Failed to delete");

      if (confirm.type === "skill") {
        setSkills((prev) => {
          const remaining = prev.filter((s) => s._id !== confirm.skillId);
          setSelectedId((cur) =>
            cur === confirm.skillId ? remaining[0]?._id ?? null : cur
          );
          return remaining;
        });

      } else {
        const data = await res.json().catch(() => ({}));
        setSkills((prev) =>
          prev.map((s) =>
            s._id !== confirm.skillId
              ? s
              : data.skill || {
                  ...s,
                  evidence: (s.evidence || []).filter(
                    (e) => e._id !== confirm.evidenceId
                  ),
                }
          )
        );
        notify("Proof deleted.");
      }
    } catch {
      notify("Action failed.");
    } finally {
      setConfirm(null);
    }
  };

  const getRoadmap = (name) => {
    if (onGenerateRoadmap) onGenerateRoadmap(name, aiResult.roleTitle);
    else if (onNavigate) onNavigate("Career Roadmap", { focusSkills: [name] });
    else notify(`Roadmap for ${name} is coming soon.`);
  };

  const filters = [
    { key: "all", label: "All", count: total },
    { key: "proofied", label: "Proofied", count: proofiedCount },
    { key: "needs", label: "Needs proof", count: needsProof },
  ];

  return (
    <>
      <div
        style={{ fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif" }}
        className="space-y-5 bg-[#faf8f5]"
      >
        {toast && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800 shadow-xs"
          >
            <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
            <span>{toast}</span>
          </div>
        )}

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Left Column: Your Skills */}
          <section className="flex flex-col rounded-3xl border border-stone-200/80 bg-white p-6 shadow-xs sm:p-7 lg:col-span-7">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                  Your Skills
                </h1>
                <p className="mt-0.5 text-xs text-stone-500 sm:text-sm">
                  Manage your stack, verify with proof, and search anytime
                </p>
              </div>

              <button
                type="button"
                onClick={openAddSkillModal}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#c84b31] px-4 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#b03f28] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c84b31] focus-visible:ring-offset-2"
              >
                <Plus size={16} />
                <span>Add Skill</span>
              </button>
            </div>

            <div className="mt-5">
              <SearchInputBar
                value={skillQuery}
                onChange={setSkillQuery}
                onClear={() => setSkillQuery("")}
                placeholder="Search your skills (e.g., Java, React, Intermediate...)"
                ariaLabel="Search your skills"
                submitLabel="Search your skills"
              />
            </div>

            {total > 0 && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-4">
                <div
                  className="flex flex-wrap items-center gap-2"
                  role="tablist"
                  aria-label="Filter skills"
                >
                  {filters.map((f) => {
                    const active = filter === f.key;
                    return (
                      <button
                        key={f.key}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setFilter(f.key)}
                        className={`inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-xs font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c84b31] ${
                          active
                            ? "border-[#c84b31] bg-[#fdf4f2] text-[#c84b31]"
                            : "border-stone-200/90 bg-white text-slate-700 hover:border-stone-300 hover:bg-[#faf8f5]"
                        }`}
                      >
                        <span>{f.label}</span>
                        <span
                          className={`inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[11px] font-bold leading-none ${
                            active
                              ? "bg-[#c84b31] text-white"
                              : "bg-stone-100 text-stone-600"
                          }`}
                        >
                          {f.count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {skillQuery && (
                  <span className="text-xs font-medium text-stone-500">
                    {visibleSkills.length} result
                    {visibleSkills.length === 1 ? "" : "s"}
                  </span>
                )}
              </div>
            )}

            <div className="mt-4">
              {loading ? (
                <div className="flex min-h-[240px] items-center justify-center rounded-2xl bg-[#faf8f5] text-sm font-medium text-stone-500">
                  Loading your skills...
                </div>
              ) : total === 0 ? (
                <div className="flex min-h-[240px] flex-col items-center justify-center rounded-2xl border border-dashed border-stone-200 bg-[#faf8f5]/70 px-6 py-10 text-center">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#c84b31]/15 bg-[#fdf4f2] text-[#c84b31]">
                    <Layers size={20} />
                  </span>
                  <p className="mt-3 text-sm font-bold text-slate-900">
                    No skills added yet
                  </p>
                  <p className="mt-1 max-w-xs text-xs text-stone-500">
                    Add your first skill and attach a project or certificate to stand out.
                  </p>
                  <button
                    type="button"
                    onClick={openAddSkillModal}
                    className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#c84b31] px-4 text-xs font-bold text-white transition-colors hover:bg-[#b03f28]"
                  >
                    <Plus size={14} />
                    <span>Add Skill</span>
                  </button>
                </div>
              ) : visibleSkills.length === 0 ? (
                <div className="flex min-h-[200px] flex-col items-center justify-center rounded-2xl bg-[#faf8f5] px-6 py-8 text-center">
                  <p className="text-sm font-bold text-slate-800">
                    {skillQuery
                      ? `No skills matching "${skillQuery}"`
                      : "No skills match this filter"}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setFilter("all");
                      setSkillQuery("");
                    }}
                    className="mt-3 rounded-xl border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-stone-700 transition-colors hover:bg-[#fdf4f2] hover:text-[#c84b31]"
                  >
                    Reset filters
                  </button>
                </div>
              ) : (
                <>
                  <div
                    className="flex flex-wrap gap-2.5"
                    role="list"
                    aria-label="Your skills"
                  >
                    {visibleSkills.map((s) => {
                      const proofied = isProofied(s);
                      const selected = activeSkill?._id === s._id;
                      return (
                        <button
                          key={s._id}
                          type="button"
                          onClick={() => setSelectedId(s._id)}
                          aria-pressed={selected}
                          className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-semibold transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c84b31] ${
                            selected
                              ? "border-[#c84b31] bg-[#fdf4f2] text-[#c84b31] shadow-2xs ring-2 ring-[#c84b31]/15"
                              : "border-stone-200/90 bg-white text-slate-800 hover:border-stone-300 hover:bg-[#faf8f5]"
                          }`}
                        >
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md ${
                              proofied
                                ? "bg-emerald-50 text-emerald-600"
                                : "bg-amber-50 text-amber-600"
                            }`}
                          >
                            {proofied ? (
                              <BadgeCheck size={13} aria-hidden="true" />
                            ) : (
                              <AlertCircle size={13} aria-hidden="true" />
                            )}
                          </span>
                          <span className="truncate">
                            {formatSkillTitle(s.skill_name)}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {activeSkill && (
                    <SelectedSkillDetail
                      skill={activeSkill}
                      onAddProof={() => setProofFor(activeSkill._id)}
                      onRemoveSkill={() =>
                        setConfirm({ type: "skill", skillId: activeSkill._id })
                      }
                      onRemoveProof={(evId) =>
                        setConfirm({
                          type: "evidence",
                          skillId: activeSkill._id,
                          evidenceId: evId,
                        })
                      }
                    />
                  )}
                </>
              )}
            </div>
          </section>

          {/* Right Column: AI Career Match */}
          <aside className="lg:sticky lg:top-6 lg:col-span-5">
            <section className="flex flex-col rounded-3xl border border-stone-200/80 bg-white p-6 shadow-xs sm:p-7">
              <div className="flex items-center gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#c84b31]/15 bg-[#fdf4f2] text-[#c84b31]">
                  <Sparkles size={19} />
                </span>
                <div className="min-w-0">
                  <h2 className="text-lg font-extrabold tracking-tight text-slate-900">
                    AI Career Match
                  </h2>
                  <p className="text-xs font-medium text-stone-500">
                    {aiStatus === "done"
                      ? `Role benchmark: ${aiResult.roleTitle}`
                      : "Compare your skills against target roles"}
                  </p>
                </div>
              </div>

              <div className="mt-5">
                <SearchInputBar
                  value={roleInput}
                  onChange={(val) => {
                    setRoleInput(val);
                    setRoleError("");
                  }}
                  onClear={clearRoleSearch}
                  onSubmit={() => runSearch(roleInput)}
                  placeholder="e.g., Full Stack Developer..."
                  ariaLabel="Target job role"
                  submitLabel="Search role match"
                  loading={aiStatus === "loading"}
                  error={roleError}
                />
              </div>

              <div className="mt-5">
                {aiStatus === "idle" && (
                  <div className="flex min-h-[240px] flex-col items-center justify-center rounded-2xl bg-[#faf8f5] px-5 py-8 text-center">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#c84b31]/15 bg-[#fdf4f2] text-[#c84b31]">
                      <Target size={20} />
                    </span>
                    <p className="mt-3 text-sm font-bold text-slate-900">
                      No role selected yet
                    </p>
                    <p className="mt-1 max-w-xs text-xs leading-relaxed text-stone-500">
                      Search a target role or pick a suggestion below to see matched skills and gaps.
                    </p>
                    <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                      {SUGGESTED_ROLES.map((role) => (
                        <button
                          key={role}
                          type="button"
                          onClick={() => runSearch(role)}
                          className="rounded-full border border-stone-200/90 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-[#c84b31]/40 hover:bg-[#fdf4f2] hover:text-[#c84b31]"
                        >
                          {role}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {aiStatus === "loading" && (
                  <div className="space-y-2.5">
                    {[0, 1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className="h-12 animate-pulse rounded-xl bg-[#faf8f5]"
                      />
                    ))}
                  </div>
                )}

                {aiStatus === "unknown" && (
                  <div className="rounded-2xl bg-[#faf8f5] px-5 py-8 text-center">
                    <p className="text-sm font-bold text-slate-900">
                      No preset breakdown for &ldquo;{roleInput}&rdquo;
                    </p>
                    <p className="mt-1 text-xs text-stone-500">
                      Try one of these popular roles:
                    </p>
                    <div className="mt-3.5 flex flex-wrap justify-center gap-1.5">
                      {SUGGESTED_ROLES.map((role) => (
                        <button
                          key={role}
                          type="button"
                          onClick={() => runSearch(role)}
                          className="rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-[#c84b31]/40 hover:bg-[#fdf4f2] hover:text-[#c84b31]"
                        >
                          {role}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {aiStatus === "done" && (
                  <div className="space-y-4">
                    <div className="rounded-2xl bg-[#faf8f5] p-4">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                          Role Readiness
                        </p>
                        <p className="text-xs font-extrabold text-slate-900">
                          {matched.length} / {requiredTotal} skills ({matchPct}%)
                        </p>
                      </div>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-stone-200/80">
                        <div
                          className="h-full rounded-full bg-[#c84b31] transition-all duration-500"
                          style={{ width: `${matchPct}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                        Matched ({matched.length})
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {matched.length > 0 ? (
                          matched.map((m) => (
                            <span
                              key={m.name}
                              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50/90 px-2.5 py-1 text-xs font-semibold text-emerald-700"
                            >
                              <CheckCircle2 size={12} aria-hidden="true" />
                              {formatSkillTitle(m.name)}
                            </span>
                          ))
                        ) : (
                          <p className="text-xs text-stone-500">
                            None of the core skills for this role are in your list yet.
                          </p>
                        )}
                      </div>
                    </div>

                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                        Skill Gaps ({missing.length})
                      </p>
                      {missing.length === 0 ? (
                        <p className="mt-2 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-700">
                          You have all core skills for {aiResult.roleTitle}!
                        </p>
                      ) : (
                        <ul className="mt-2 space-y-2">
                          {missing.map((s) => (
                            <li
                              key={s.name}
                              className="flex items-center justify-between gap-3 rounded-xl border border-stone-200/75 bg-[#faf8f5]/75 px-3.5 py-2.5 transition-colors hover:border-[#c84b31]/30 hover:bg-white"
                            >
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-bold text-slate-900">
                                  {formatSkillTitle(s.name)}
                                </p>
                                <p className="truncate text-xs text-stone-500">
                                  {s.reason}
                                </p>
                              </div>
                              <div className="flex shrink-0 items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => getRoadmap(s.name)}
                                  className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#c84b31]/20 bg-white px-2.5 text-[11px] font-bold text-[#c84b31] transition-colors hover:bg-[#fdf4f2]"
                                >
                                  <Compass size={12} />
                                  <span>Roadmap</span>
                                </button>
                                <IconButton
                                  label={`Add ${s.name}`}
                                  onClick={() =>
                                    addSkill(
                                      {
                                        skill_name: s.name,
                                        proficiency_level: "Beginner",
                                      },
                                      true
                                    )
                                  }
                                  className="bg-white ring-1 ring-inset ring-stone-200/80"
                                >
                                  <Plus size={14} />
                                </IconButton>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </section>
          </aside>
        </div>
      </div>

      {/* Add Skill Modal */}
      <Modal
        open={showAddModal}
        onClose={() => !savingSkill && setShowAddModal(false)}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleModalAddSubmit} className="p-6 sm:p-7">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#c84b31]/20 bg-[#fdf4f2] text-[#c84b31]">
              <Plus size={18} />
            </span>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900">
                Add a New Skill
              </h2>
              <p className="text-xs text-stone-500">
                Choose a skill name and set your proficiency level.
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="modal-skill-name"
                className="block text-xs font-bold uppercase tracking-wider text-stone-600"
              >
                Skill Name
              </label>
              <input
                ref={skillNameInputRef}
                id="modal-skill-name"
                type="text"
                value={skillName}
                onChange={(e) => {
                  setSkillName(e.target.value);
                  setAddError("");
                }}
                placeholder="e.g., React, TypeScript, Node.js, Figma"
                className="mt-1.5 h-11 w-full rounded-xl border border-stone-200 bg-[#faf8f5] px-3.5 text-sm font-medium text-slate-900 outline-none transition-all placeholder:text-stone-400 focus:border-[#c84b31] focus:bg-white focus:ring-4 focus:ring-[#c84b31]/10"
              />
              {addError && (
                <p className="mt-1.5 text-xs font-semibold text-red-600">
                  {addError}
                </p>
              )}
            </div>

            <div>
              <span className="block text-xs font-bold uppercase tracking-wider text-stone-600">
                Proficiency Level
              </span>
              <div
                role="radiogroup"
                aria-label="Proficiency level"
                className="mt-1.5 grid grid-cols-3 gap-2"
              >
                {LEVELS.map((lvl) => {
                  const selected = proficiencyLevel === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setProficiencyLevel(lvl)}
                      className={`flex h-10 items-center justify-center rounded-xl border text-xs font-bold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c84b31] ${
                        selected
                          ? "border-[#c84b31] bg-[#fdf4f2] text-[#c84b31] ring-2 ring-[#c84b31]/15"
                          : "border-stone-200 bg-[#faf8f5] text-slate-700 hover:border-stone-300 hover:bg-white"
                      }`}
                    >
                      {lvl}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-stone-100 pt-4">
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              disabled={savingSkill}
              className="h-10 rounded-xl px-4 text-sm font-bold text-stone-600 transition-colors hover:bg-[#faf8f5] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingSkill}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#c84b31] px-5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#b03f28] disabled:opacity-60"
            >
              {savingSkill ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  <span>Adding...</span>
                </>
              ) : (
                <>
                  <Plus size={15} />
                  <span>Add Skill</span>
                </>
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Proof Modal */}
      <AddProofModal
        skill={proofSkill}
        onClose={() => setProofFor(null)}
        onSave={addProof}
      />

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        maxWidth="max-w-md"
      >
        <div className="p-6 sm:p-7">
          <h3 className="text-xl font-extrabold text-slate-900">
            {confirm?.type === "skill"
              ? "Remove this skill?"
              : "Delete this proof?"}
          </h3>
          <p className="mt-2 text-sm text-stone-600">
            This action cannot be undone.
          </p>
          <div className="mt-6 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setConfirm(null)}
              className="h-10 rounded-xl px-4 text-sm font-bold text-stone-600 transition-colors hover:bg-[#faf8f5]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={doConfirm}
              className="h-10 rounded-xl bg-[#c84b31] px-5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#b03f28]"
            >
              Delete
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}