import React, { useState, useEffect, useMemo, useRef } from "react";
import { useOutletContext } from "react-router-dom";
import {
  Briefcase,
  Search,
  CalendarCheck,
  ChevronRight,
  X,
  AlertTriangle,
  Building2,
  MapPin,
  Clock,
  CheckCircle2,
  XCircle,
  FileCheck,
  Calendar,
  ArrowRight,
  ChevronDown,
  Star,
  Check,
  Compass
} from "lucide-react";

import FormLayout from "../components/FormLayout";

// ==========================================
// MOCK DATA & CONFIGURATION
// ==========================================

const INITIAL_MOCK_USER_SKILLS = ["React", "JavaScript", "Tailwind CSS", "HTML", "Git"];

const INITIAL_MOCK_APPLICATIONS = [
  {
    application_id: "app-1",
    status: "Shortlisted",
    applied_date: "2026-06-01",
    updated_at: "2026-06-05",
    job: {
      job_id: "job-101",
      job_title: "Senior Frontend Engineer",
      location: "San Francisco, CA (Remote)",
      experience_required: "4+ years",
      is_active: true,
      description: "We are looking for an exceptional Senior Frontend Engineer to build high-performance web applications using React, Tailwind CSS, and modern web standards.",
      required_skills: ["React", "JavaScript", "Tailwind CSS", "TypeScript", "GraphQL"]
    },
    company: {
      employer_id: "emp-1",
      company_name: "Vercel",
      industry: "Cloud Infrastructure"
    },
    interview: {
      interview_id: "int-1",
      interview_date: "2026-06-12T14:00:00Z",
      status: "Sent",
      message_details: "Initial technical screening with the engineering lead via Zoom."
    }
  },
  {
    application_id: "app-2",
    status: "Under Review",
    applied_date: "2026-06-03",
    updated_at: "2026-06-04",
    job: {
      job_id: "job-102",
      job_title: "Full Stack Developer",
      location: "New York, NY",
      experience_required: "3+ years",
      is_active: true,
      description: "Join our core product team building scalable financial dashboards and payment workflows.",
      required_skills: ["JavaScript", "React", "Node.js", "SQL", "Tailwind CSS"]
    },
    company: {
      employer_id: "emp-2",
      company_name: "Stripe",
      industry: "Fintech"
    },
    interview: null
  },
  {
    application_id: "app-3",
    status: "Applied",
    applied_date: "2026-06-07",
    updated_at: "2026-06-07",
    job: {
      job_id: "job-103",
      job_title: "UI/UX Developer",
      location: "Austin, TX (Hybrid)",
      experience_required: "2+ years",
      is_active: true,
      description: "We are seeking a designer-developer hybrid who loves crafting polished interfaces in React and Tailwind CSS.",
      required_skills: ["React", "Tailwind CSS", "Figma", "HTML", "JavaScript"]
    },
    company: {
      employer_id: "emp-3",
      company_name: "Linear",
      industry: "Developer Tools"
    },
    interview: null
  },
  {
    application_id: "app-4",
    status: "Applied",
    applied_date: "2026-06-02",
    updated_at: "2026-06-02",
    job: {
      job_id: "job-104",
      job_title: "Backend Go Engineer",
      location: "Remote",
      experience_required: "5+ years",
      is_active: true,
      description: "Build ultra-fast distributed data pipelines and microservices in Go.",
      required_skills: ["Go", "Kubernetes", "PostgreSQL", "Docker"]
    },
    company: {
      employer_id: "emp-4",
      company_name: "Cloudflare",
      industry: "Security & Networking"
    },
    interview: null
  },
  {
    application_id: "app-5",
    status: "Rejected",
    applied_date: "2026-05-15",
    updated_at: "2026-05-20",
    job: {
      job_id: "job-105",
      job_title: "Junior Product Designer",
      location: "Seattle, WA",
      experience_required: "1+ year",
      is_active: false,
      description: "Design intuitive user flows and design systems for enterprise software.",
      required_skills: ["Figma", "Design Systems", "Prototyping", "User Research"]
    },
    company: {
      employer_id: "emp-5",
      company_name: "Figma",
      industry: "Design Software"
    },
    interview: null
  }
];

// ==========================================
// UTILITY HELPERS
// ==========================================

const stringToColorHash = (str = "") => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const colors = [
    "bg-brand-50 text-brand-700 ring-brand-200",
    "bg-amber-50 text-amber-800 ring-amber-200",
    "bg-emerald-50 text-emerald-800 ring-emerald-200",
    "bg-sky-50 text-sky-800 ring-sky-200",
    "bg-purple-50 text-purple-800 ring-purple-200",
    "bg-stone-100 text-stone-800 ring-stone-200"
  ];
  return colors[Math.abs(hash) % colors.length];
};

const formatDate = (dateStr) => {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
};

const formatDateTime = (dateStr) => {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }) +
    " · " +
    date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
};

// ==========================================
// REUSABLE ATOMIC COMPONENTS
// ==========================================

const Avatar = ({ name = "", size = "w-10 h-10 text-sm" }) => {
  const initials = name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();
  const colorClass = stringToColorHash(name);

  return (
    <div className={`${size} rounded-xl flex items-center justify-center font-bold shrink-0 ring-1 ring-black/5 ${colorClass}`}>
      {initials || "CF"}
    </div>
  );
};

const Toast = ({ message, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 4000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 right-6 z-[70] flex items-center gap-3 bg-stone-900 text-white px-4 py-3 rounded-xl shadow-floating text-sm font-medium animate-in fade-in slide-in-from-bottom-4 duration-200"
    >
      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
      <span>{message}</span>
      <button
        onClick={onClose}
        aria-label="Close notification"
        className="ml-2 text-stone-400 hover:text-white transition-colors"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};

const Modal = ({ isOpen, onClose, title, children, maxWidth = "max-w-md" }) => {
  const modalRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-sm animate-in fade-in duration-150">
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        className={`bg-white rounded-2xl shadow-floating w-full ${maxWidth} overflow-hidden border border-slate-100 flex flex-col max-h-[90vh]`}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-stone-900">{title}</h2>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-400 hover:text-stone-700 hover:bg-stone-50 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};

// ==========================================
// SUB-COMPONENTS FOR DRAWER & LIST
// ==========================================

const STEP_TONE = {
  Applied: { icon: FileCheck, cls: "bg-brand-50 text-brand-600 border-brand-300", text: "text-brand-600" },
  "Under Review": { icon: Clock, cls: "bg-brand-100 text-brand-800 border-brand-300", text: "text-brand-800" },
  Shortlisted: { icon: Star, cls: "bg-emerald-50 text-emerald-700 border-emerald-300", text: "text-emerald-700" },
  Accepted: { icon: CheckCircle2, cls: "bg-emerald-600 text-white border-emerald-600", text: "text-emerald-700" },
  Rejected: { icon: XCircle, cls: "bg-brand-200 text-brand-900 border-brand-400", text: "text-brand-800" },
  Withdrawn: { icon: X, cls: "bg-stone-100 text-stone-600 border-stone-300", text: "text-stone-600" }
};

const ProgressStepper = ({ app }) => {
  const status = app.status;
  const terminal = status === "Rejected" || status === "Withdrawn";

  let steps;
  if (terminal) {
    steps = [
      { key: "Applied", label: "Applied", date: app.applied_date },
      { key: status, label: status === "Rejected" ? "Not selected" : "Withdrawn", date: app.updated_at }
    ];
  } else {
    const base = ["Applied", "Under Review", "Shortlisted"];
    if (status === "Accepted") base.push("Accepted");
    steps = base.map((label) => ({
      key: label,
      label,
      date: label === "Applied" ? app.applied_date : null
    }));
  }

  const currentIndex = terminal ? 1 : Math.max(0, steps.findIndex((s) => s.key === status));

  return (
    <ol className="flex w-full items-start" aria-label="Application progress">
      {steps.map((step, i) => {
        const isDone = i < currentIndex;
        const isCurrent = i === currentIndex;
        const tone = STEP_TONE[step.key] || STEP_TONE.Applied;
        const Icon = tone.icon;
        const isLast = i === steps.length - 1;

        return (
          <li
            key={step.key}
            aria-current={isCurrent ? "step" : undefined}
            className="relative flex flex-1 flex-col items-center px-1 text-center"
          >
            {!isLast && (
              <span
                aria-hidden="true"
                className={`absolute left-[calc(50%+24px)] top-4 h-0.5 w-[calc(100%-48px)] -translate-y-1/2 rounded-full ${
                  i < currentIndex ? "bg-brand-500" : "bg-stone-200"
                }`}
              />
            )}

            <span
              className={`flex h-8 w-8 items-center justify-center rounded-full border-2 ${
                isDone
                  ? "border-brand-500 bg-brand-500 text-white"
                  : isCurrent
                  ? tone.cls
                  : "border-stone-200 bg-white text-stone-300"
              }`}
            >
              {isDone ? (
                <Check className="h-4 w-4" aria-hidden="true" />
              ) : isCurrent ? (
                <Icon className="h-4 w-4" aria-hidden="true" />
              ) : (
                <span className="h-1.5 w-1.5 rounded-full bg-stone-300" />
              )}
            </span>

            <p
              className={`mt-2.5 text-xs sm:text-sm ${
                isCurrent ? "font-semibold text-stone-900" : isDone ? "font-medium text-stone-700" : "font-medium text-stone-400"
              }`}
            >
              {step.label}
            </p>
            <p className={`mt-0.5 text-[11px] ${isCurrent ? `font-medium ${tone.text}` : "text-stone-400"}`}>
              {isCurrent && i > 0 && !terminal
                ? "Current status"
                : step.date
                ? formatDate(step.date)
                : isCurrent
                ? "Current status"
                : "Pending"}
            </p>
          </li>
        );
      })}
    </ol>
  );
};

const InfoTile = ({ icon: Icon, label, value, hint }) => (
  <div className="flex items-start gap-3 rounded-xl border border-stone-200/80 bg-white p-3.5">
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
      <Icon className="h-4 w-4" aria-hidden="true" />
    </span>
    <div className="min-w-0">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">{label}</p>
      <p className="truncate text-sm font-semibold text-stone-900">{value}</p>
      {hint && <p className="text-[11px] text-stone-400">{hint}</p>}
    </div>
  </div>
);

const ApplicationDetailsModal = ({
  app,
  isOpen,
  onClose,
  userSkills,
  onNavigate,
  onWithdrawClick,
  onReportClick,
  escapeEnabled = true
}) => {
  const closeButtonRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && escapeEnabled) onClose();
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
      const focusTimer = setTimeout(() => closeButtonRef.current?.focus(), 50);
      return () => {
        clearTimeout(focusTimer);
        window.removeEventListener("keydown", handleKeyDown);
        document.body.style.overflow = "";
      };
    }
  }, [isOpen, onClose, escapeEnabled]);

  if (!isOpen || !app) return null;

  const job = app.job || {};
  const company = app.company || {};
  const requiredSkills = job.required_skills || [];
  const hasSkill = (skill) => userSkills.some((us) => us.toLowerCase() === skill.toLowerCase());
  const missingSkills = requiredSkills.filter((s) => !hasSkill(s));
  const matchedCount = requiredSkills.length - missingSkills.length;
  const matchPercent = requiredSkills.length ? Math.round((matchedCount / requiredSkills.length) * 100) : 0;
  const wasUpdated = app.updated_at && app.updated_at !== app.applied_date;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-stone-900/40 p-4 backdrop-blur-sm animate-in fade-in duration-200 motion-reduce:animate-none"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Application details for ${job.job_title}`}
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-floating animate-in zoom-in-95 fade-in duration-200 motion-reduce:animate-none"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-stone-100 px-6 py-5 sm:px-8">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar name={company.company_name} size="w-14 h-14 text-lg" />
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-lg font-bold tracking-tight text-stone-900 sm:text-xl">{job.job_title}</h2>
                {!job.is_active && (
                  <span className="rounded-md bg-stone-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-stone-500">
                    Job closed
                  </span>
                )}
              </div>
              <p className="flex items-center gap-1.5 truncate text-sm text-stone-500">
                <Building2 className="h-4 w-4 shrink-0 text-stone-400" aria-hidden="true" />
                <span className="truncate">
                  {company.company_name}
                  {company.industry ? ` · ${company.industry}` : ""}
                </span>
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <span className="hidden sm:inline-flex">
              <StatusBadge status={app.status} />
            </span>
            <button
              ref={closeButtonRef}
              onClick={onClose}
              aria-label="Close application details"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-500"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-6 overflow-y-auto bg-stone-50/50 px-6 py-6 sm:px-8">
          <section className="rounded-2xl border border-stone-200/80 bg-white px-4 py-5 sm:px-6">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">Application progress</h3>
              <span className="sm:hidden">
                <StatusBadge status={app.status} />
              </span>
            </div>
            <ProgressStepper app={app} />
            {app.status === "Rejected" && (
              <p className="mt-5 rounded-xl bg-brand-50 px-4 py-3 text-xs leading-relaxed text-brand-800">
                The employer decided to move forward with other candidates. Closing the skill gaps below can strengthen your next application.
              </p>
            )}
            {app.status === "Withdrawn" && (
              <p className="mt-5 rounded-xl bg-stone-100 px-4 py-3 text-xs leading-relaxed text-stone-600">
                You withdrew this application.
              </p>
            )}
          </section>

          {app.interview && (
            <section className="flex flex-col gap-3 rounded-2xl border border-brand-200 bg-brand-50/60 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-brand-600 ring-1 ring-brand-200">
                  <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-brand-800">Interview invitation · {formatDateTime(app.interview.interview_date)}</p>
                  <p className="text-xs leading-relaxed text-brand-900/80">{app.interview.message_details}</p>
                </div>
              </div>
              <button
                onClick={() => onNavigate("Interviews")}
                className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl border border-brand-200 bg-white px-3.5 py-2 text-xs font-semibold text-brand-700 transition-colors hover:border-brand-300 hover:bg-brand-50 sm:self-center"
              >
                View invitation <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </section>
          )}

          <div className="grid gap-6 md:grid-cols-5">
            <section className="space-y-4 md:col-span-3">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">Job overview</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <InfoTile icon={MapPin} label="Location" value={job.location || "Remote"} />
                <InfoTile icon={Briefcase} label="Experience" value={job.experience_required || "Not specified"} />
                <div className="sm:col-span-2">
                  <InfoTile
                    icon={Calendar}
                    label="Applied on"
                    value={formatDate(app.applied_date)}
                    hint={wasUpdated ? `Last updated ${formatDate(app.updated_at)}` : undefined}
                  />
                </div>
              </div>
              <div className="rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-5">
                <h4 className="mb-1.5 text-sm font-semibold text-stone-900">Description</h4>
                <p className="whitespace-pre-line text-sm leading-relaxed text-stone-600">{job.description}</p>
              </div>
            </section>

            <section className="space-y-4 md:col-span-2">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">Skill match</h3>
              <div className="space-y-4 rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-5">
                <div className="flex items-end justify-between">
                  <div>
                    <p className="text-3xl font-black leading-none tracking-tight text-stone-900">{matchPercent}%</p>
                    <p className="mt-1.5 text-xs text-stone-500">
                      {matchedCount} of {requiredSkills.length} skills matched
                    </p>
                  </div>
                </div>
                <div
                  className="h-2 w-full overflow-hidden rounded-full bg-stone-100"
                  role="progressbar"
                  aria-valuenow={matchPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Skill match"
                >
                  <div className="h-full rounded-full bg-brand-500 transition-all duration-500" style={{ width: `${matchPercent}%` }} />
                </div>

                <ul className="space-y-2">
                  {requiredSkills.map((skill) => {
                    const matched = hasSkill(skill);
                    return (
                      <li
                        key={skill}
                        className="flex items-center justify-between gap-2 rounded-xl border border-stone-100 bg-stone-50/70 px-3 py-2 text-xs"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          {matched ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                          ) : (
                            <span className="h-4 w-4 shrink-0 rounded-full border-2 border-brand-300" aria-hidden="true" />
                          )}
                          <span className={`truncate font-medium ${matched ? "text-stone-900" : "text-stone-600"}`}>{skill}</span>
                        </span>
                        {matched ? (
                          <span className="shrink-0 font-semibold text-emerald-700">Matched</span>
                        ) : (
                          <button
                            onClick={() => onNavigate("Career Roadmap", { focusSkills: [skill] })}
                            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-600 transition-colors hover:bg-brand-100 hover:text-brand-700 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-500"
                          >
                            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                            Roadmap
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>

                {missingSkills.length > 1 && (
                  <button
                    onClick={() => onNavigate("Career Roadmap", { focusSkills: missingSkills })}
                    className="flex w-full items-center justify-center gap-1.5 rounded-full bg-brand-50 px-3 py-2.5 text-xs font-bold text-brand-600 transition-colors hover:bg-brand-100 hover:text-brand-700 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-500"
                  >
                    <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                    Roadmap for {missingSkills.length} missing skills
                  </button>
                )}
              </div>
            </section>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 bg-white px-6 py-4 sm:px-8">
          <div className="flex items-center gap-1">
            <button
              onClick={() => onReportClick(app)}
              className="rounded-lg px-3 py-2 text-xs font-semibold text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900"
            >
              Report company
            </button>
            {app.status === "Applied" && (
              <button
                onClick={() => onWithdrawClick(app)}
                className="rounded-lg px-3 py-2 text-xs font-semibold text-brand-700 transition-colors hover:bg-brand-50"
              >
                Withdraw
              </button>
            )}
          </div>
          <button
            onClick={() => onNavigate("Find Jobs", { jobId: job.job_id })}
            className="rounded-xl bg-brand-500 px-5 py-2.5 text-xs font-semibold text-white shadow-2xs transition-all hover:bg-brand-600 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
          >
            View job posting
          </button>
        </div>
      </div>
    </div>
  );
};

// Custom "Sort by" dropdown (listbox pattern)
const SORT_OPTIONS = ["Newest applied", "Oldest applied", "Recently updated"];

const SortDropdown = ({ value, onChange }) => {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const buttonRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="relative ml-auto flex items-center gap-3">
      <span className="hidden text-sm text-stone-500 sm:inline">Sort by:</span>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Sort applications, currently ${value}`}
        className={`flex h-10 min-w-[10.5rem] items-center justify-between gap-3 rounded-xl border bg-white px-4 text-sm font-medium text-stone-900 transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-500/40 ${
          open ? "border-brand-300" : "border-stone-200 hover:border-stone-300"
        }`}
      >
        <span>{value}</span>
        <ChevronDown
          className={`h-4 w-4 text-stone-500 transition-transform duration-200 motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label="Sort applications"
          className="absolute right-0 top-full z-30 mt-2 w-56 rounded-2xl border border-stone-200 bg-white p-2 shadow-lg animate-in fade-in zoom-in-95 duration-150 motion-reduce:animate-none"
        >
          {SORT_OPTIONS.map((option) => {
            const selected = option === value;
            return (
              <li key={option} role="option" aria-selected={selected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(option);
                    setOpen(false);
                    buttonRef.current?.focus();
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-4 py-2.5 text-left text-sm transition-colors focus:outline-hidden focus-visible:bg-stone-100 ${
                    selected
                      ? "bg-stone-100 font-bold text-brand-700"
                      : "font-medium text-stone-700 hover:bg-stone-50"
                  }`}
                >
                  <span>{option}</span>
                  {selected && <Check className="h-4 w-4 text-brand-600" aria-hidden="true" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

// Status badge: icon + text + color, so status never relies on color alone
const STATUS_BADGE = {
  Applied: { icon: FileCheck, cls: "bg-brand-50 text-brand-600 ring-brand-200" },
  "Under Review": { icon: Clock, cls: "bg-brand-100 text-brand-800 ring-brand-300" },
  Shortlisted: { icon: Star, cls: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  Accepted: { icon: CheckCircle2, cls: "bg-emerald-600 text-white ring-emerald-600" },
  Rejected: { icon: XCircle, cls: "bg-brand-200 text-brand-900 ring-brand-300" },
  Withdrawn: { icon: X, cls: "bg-stone-100 text-stone-600 ring-stone-200" }
};

const StatusBadge = ({ status }) => {
  const cfg = STATUS_BADGE[status] || { icon: FileCheck, cls: "bg-stone-100 text-stone-700 ring-stone-200" };
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${cfg.cls}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {status}
    </span>
  );
};

const ApplicationRow = ({ app, onRowClick }) => {
  const job = app.job || {};
  const company = app.company || {};
  const wasUpdated = app.updated_at && app.updated_at !== app.applied_date;

  return (
    <button
      type="button"
      onClick={() => onRowClick(app)}
      aria-label={`View application for ${job.job_title} at ${company.company_name}, status ${app.status}`}
      className="group grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-4 rounded-2xl border border-stone-200/80 bg-white px-5 py-4 text-left shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md focus:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 motion-reduce:transition-none motion-reduce:hover:translate-y-0 md:grid-cols-[minmax(0,1fr)_160px_200px_32px] md:gap-y-0 md:py-5"
    >
      {/* JOB & COMPANY */}
      <div className="col-span-2 flex min-w-0 items-center gap-4 md:col-span-1">
        <Avatar name={company.company_name} size="w-12 h-12 text-base" />
        <div className="min-w-0 space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="truncate text-[15px] font-semibold leading-tight text-stone-900 transition-colors group-hover:text-brand-600">
              {job.job_title}
            </span>
            {!job.is_active && (
              <span className="shrink-0 rounded-md bg-stone-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-stone-500">
                Closed
              </span>
            )}
          </div>
          <div className="flex min-w-0 items-center gap-1.5 text-xs text-stone-500">
            <Building2 className="h-3.5 w-3.5 shrink-0 text-stone-400" aria-hidden="true" />
            <span className="truncate">{company.company_name}</span>
            <span aria-hidden="true" className="text-stone-300">•</span>
            <MapPin className="h-3.5 w-3.5 shrink-0 text-stone-400" aria-hidden="true" />
            <span className="truncate">{job.location || "Remote"}</span>
          </div>
        </div>
      </div>

      {/* APPLIED DATE */}
      <div className="text-xs">
        <p className="text-sm font-medium text-stone-800">
          <span className="font-normal text-stone-400 md:hidden">Applied </span>
          {formatDate(app.applied_date)}
        </p>
        {wasUpdated && (
          <p className="mt-0.5 text-[11px] text-stone-400">Updated {formatDate(app.updated_at)}</p>
        )}
      </div>

      {/* STATUS */}
      <div className="flex flex-col items-end gap-1.5 md:items-start">
        <StatusBadge status={app.status} />
      </div>

      {/* Chevron */}
      <div className="hidden justify-end md:flex">
        <span className="flex h-8 w-8 items-center justify-center rounded-full text-stone-400 transition-all group-hover:bg-brand-50 group-hover:text-brand-600">
          <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </span>
      </div>
    </button>
  );
};

// ==========================================
// MAIN PAGE COMPONENT
// ==========================================

export default function JobSeekerApplication({
  initialApplications = INITIAL_MOCK_APPLICATIONS,
  userSkills = INITIAL_MOCK_USER_SKILLS,
  onNavigate: propOnNavigate,
  onReport
}) {
  const outlet = useOutletContext() || {};
  const onNavigate =
    propOnNavigate ||
    outlet.onNavigate ||
    ((label, params) => console.log("Navigate:", label, params));

  const [applications, setApplications] = useState(initialApplications);
  const [selectedStatusTab, setSelectedStatusTab] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState("Newest applied");
  const [selectedAppId, setSelectedAppId] = useState(null);

  const selectedApp = useMemo(
    () => applications.find((a) => a.application_id === selectedAppId) || null,
    [applications, selectedAppId]
  );

  // Modals state
  const [withdrawModalOpen, setWithdrawModalOpen] = useState(false);
  const [appToWithdraw, setAppToWithdraw] = useState(null);

  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [appToReport, setAppToReport] = useState(null);

  const [toastMessage, setToastMessage] = useState(null);

  // Tabs definitions with counts
  const tabList = useMemo(() => {
    const counts = {
      All: applications.length,
      Applied: applications.filter((a) => a.status === "Applied").length,
      "Under Review": applications.filter((a) => a.status === "Under Review").length,
      Shortlisted: applications.filter((a) => a.status === "Shortlisted").length,
      Accepted: applications.filter((a) => a.status === "Accepted").length,
      Rejected: applications.filter((a) => a.status === "Rejected").length,
      Withdrawn: applications.filter((a) => a.status === "Withdrawn").length
    };

    const baseTabs = ["All", "Applied", "Under Review", "Shortlisted", "Rejected"];
    if (counts.Accepted > 0) {
      baseTabs.splice(4, 0, "Accepted");
    }
    if (counts.Withdrawn > 0) {
      baseTabs.push("Withdrawn");
    }
    return baseTabs.map((tab) => ({ label: tab, count: counts[tab] || 0 }));
  }, [applications]);

  // Filter & Sort logic
  const filteredApplications = useMemo(() => {
    return applications
      .filter((app) => {
        const matchesTab = selectedStatusTab === "All" || app.status === selectedStatusTab;
        const q = searchQuery.toLowerCase();
        const matchesSearch =
          !q ||
          app.job?.job_title?.toLowerCase().includes(q) ||
          app.company?.company_name?.toLowerCase().includes(q);
        return matchesTab && matchesSearch;
      })
      .sort((a, b) => {
        if (sortOrder === "Newest applied") {
          return new Date(b.applied_date) - new Date(a.applied_date);
        } else if (sortOrder === "Oldest applied") {
          return new Date(a.applied_date) - new Date(b.applied_date);
        } else if (sortOrder === "Recently updated") {
          return new Date(b.updated_at) - new Date(a.updated_at);
        }
        return 0;
      });
  }, [applications, selectedStatusTab, searchQuery, sortOrder]);

  // Handlers
  const handleWithdrawConfirm = () => {
    if (!appToWithdraw) return;
    const today = new Date().toISOString().split("T")[0];

    setApplications((prev) =>
      prev.map((app) =>
        app.application_id === appToWithdraw.application_id
          ? { ...app, status: "Withdrawn", updated_at: today }
          : app
      )
    );

    setWithdrawModalOpen(false);
    setAppToWithdraw(null);
    setSelectedAppId(null);
    setToastMessage("Application successfully withdrawn.");
  };

  const handleReportSubmit = (values) => {
    if (onReport && appToReport) {
      onReport({
        employer_id: appToReport.company?.employer_id,
        job_id: appToReport.job?.job_id,
        ...values
      });
    }
    setReportModalOpen(false);
    setAppToReport(null);
    setToastMessage("Company reported successfully. Our trust & safety team will review.");
  };

  return (
    <>
      <div className="space-y-6 max-w-7xl mx-auto pb-12 font-sans">
        {/* HERO SECTION & SEARCH/SORT TOOLBAR */}
        <section className="mb-2 pt-4 pb-6">
          <div className="w-full max-w-5xl space-y-6">
            <div>
              <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
                Applications
              </h1>
              <p className="mt-1 text-sm text-stone-500">
                Manage your active job submissions and track interview invitations.
              </p>
            </div>

            {/* Centered Search Bar */}
            <form
              onSubmit={(e) => e.preventDefault()}
              className="mx-auto w-full max-w-xl"
            >
              <div className="flex w-full items-center gap-2 rounded-2xl border border-stone-200 bg-white p-2 shadow-sm">
                <div className="flex min-w-0 flex-1 items-center rounded-xl border border-stone-200 bg-stone-50/50 px-4 py-2.5 transition focus-within:border-brand-500 focus-within:bg-white">
                  <Search
                    size={16}
                    className="mr-3 shrink-0 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search job title or company..."
                    aria-label="Search job title or company"
                    className="w-full min-w-0 bg-transparent text-xs font-semibold text-slate-800 outline-none placeholder:text-slate-400"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      aria-label="Clear search"
                      className="ml-2 shrink-0 rounded-md p-1 text-stone-400 transition hover:bg-stone-200 hover:text-slate-700"
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  aria-label="Search applications"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-500 text-white transition hover:bg-brand-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
                >
                  <Search size={18} aria-hidden="true" />
                </button>
              </div>
            </form>

            {/* Status Filter Chips Bar */}
            <div className="flex flex-wrap items-center gap-2 pt-2">
              {tabList.map((tab) => {
                const isActive = selectedStatusTab === tab.label;
                return (
                  <button
                    key={tab.label}
                    type="button"
                    onClick={() => setSelectedStatusTab(tab.label)}
                    className={`inline-flex items-center gap-1.5 rounded-2xl border px-3.5 py-2 text-xs font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                      isActive
                        ? "border-brand-500 bg-brand-50 text-brand-700 shadow-xs"
                        : "border-stone-200 bg-stone-50/50 text-slate-700 hover:bg-white hover:border-stone-300"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                        isActive ? "bg-brand-500 text-white" : "bg-stone-200/70 text-stone-600"
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}

              {/* Sort dropdown */}
              <SortDropdown value={sortOrder} onChange={setSortOrder} />
            </div>
          </div>
        </section>

        {/* Applications list */}
        <div>
          {filteredApplications.length === 0 ? (
            <div className="space-y-4 rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-16 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 ring-1 ring-brand-200">
                {applications.length === 0 ? <Briefcase className="h-6 w-6" /> : <Search className="h-6 w-6" />}
              </div>
              <div className="mx-auto max-w-sm space-y-1">
                <h3 className="text-sm font-bold text-slate-900">
                  {applications.length === 0 ? "You haven't applied to any job yet" : "No matching applications found"}
                </h3>
                <p className="text-xs text-stone-500">
                  {applications.length === 0
                    ? "Explore available positions and submit your application."
                    : "Try adjusting your search query or selecting a different status filter tab."}
                </p>
              </div>
              <div className="pt-2">
                {applications.length === 0 ? (
                  <button
                    onClick={() => onNavigate("Find Jobs")}
                    className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white shadow-2xs transition-all hover:bg-brand-600"
                  >
                    <span>Browse Jobs</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      setSelectedStatusTab("All");
                      setSearchQuery("");
                    }}
                    className="rounded-xl bg-stone-100 px-4 py-2 text-sm font-semibold text-stone-700 transition-colors hover:bg-stone-200"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-stone-200 bg-stone-50/50 p-4 shadow-soft">
              <div
                aria-hidden="true"
                className="hidden grid-cols-[minmax(0,1fr)_160px_200px_32px] gap-4 px-[21px] pb-3 pt-1 text-[11px] font-semibold uppercase tracking-wider text-stone-500 md:grid"
              >
                <div>Job &amp; Company</div>
                <div>Applied</div>
                <div>Status</div>
                <div />
              </div>

              <ul role="list" className="space-y-3">
                {filteredApplications.map((app) => (
                  <li key={app.application_id}>
                    <ApplicationRow
                      app={app}
                      onRowClick={(item) => setSelectedAppId(item.application_id)}
                    />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Application Details Modal */}
      <ApplicationDetailsModal
        app={selectedApp}
        escapeEnabled={!withdrawModalOpen && !reportModalOpen}
        isOpen={Boolean(selectedApp)}
        onClose={() => setSelectedAppId(null)}
        userSkills={userSkills}
        onNavigate={onNavigate}
        onWithdrawClick={(app) => {
          setAppToWithdraw(app);
          setWithdrawModalOpen(true);
        }}
        onReportClick={(app) => {
          setAppToReport(app);
          setReportModalOpen(true);
        }}
      />

      {/* Withdraw Confirmation Modal */}
      <Modal
        isOpen={withdrawModalOpen}
        onClose={() => {
          setWithdrawModalOpen(false);
          setAppToWithdraw(null);
        }}
        title="Withdraw Application"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 bg-amber-50 p-4 rounded-xl border border-amber-200/60 text-amber-900 text-xs">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Are you sure you want to withdraw your application for <span className="font-semibold">{appToWithdraw?.job?.job_title}</span> at <span className="font-semibold">{appToWithdraw?.company?.company_name}</span>? This action cannot be undone.
            </p>
          </div>
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              onClick={() => {
                setWithdrawModalOpen(false);
                setAppToWithdraw(null);
              }}
              className="px-4 py-2 text-xs font-semibold text-stone-600 hover:text-stone-900 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleWithdrawConfirm}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold shadow-2xs transition-all"
            >
              Yes, withdraw application
            </button>
          </div>
        </div>
      </Modal>

      {/* Report Company Modal */}
      <Modal
        isOpen={reportModalOpen}
        onClose={() => {
          setReportModalOpen(false);
          setAppToReport(null);
        }}
        title="Report Company or Listing"
        maxWidth="max-w-lg"
      >
        <div className="space-y-3">
          <p className="text-xs text-stone-500">
            Help us maintain a safe, trusted marketplace. All reports are strictly confidential.
          </p>
          <FormLayout
            title=""
            description=""
            submitLabel="Submit Report"
            submitPlacement="bottom"
            fields={[
              {
                name: "reason",
                label: "Reason for report",
                type: "select",
                placeholder: "Select a reason",
                options: [
                  { label: "Fake or scam job", value: "Fake or scam job" },
                  { label: "Asked for payment", value: "Asked for payment" },
                  { label: "Misleading information", value: "Misleading information" },
                  { label: "Inappropriate behavior", value: "Inappropriate behavior" },
                  { label: "Other", value: "Other" }
                ]
              },
              {
                name: "description",
                label: "Details",
                type: "textarea",
                placeholder: "Provide additional details (between 10 and 500 characters)...",
                minLength: 10,
                maxLength: 500
              }
            ]}
            onSubmit={handleReportSubmit}
          />
        </div>
      </Modal>

      {/* Toast Notification */}
      {toastMessage && <Toast message={toastMessage} onClose={() => setToastMessage(null)} />}
    </>
  );
}