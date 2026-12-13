
import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useOutletContext } from "react-router-dom";
import {
  Briefcase, Search, CalendarCheck, ChevronRight, X, AlertTriangle,
  Building2, MapPin, Clock, CheckCircle2, XCircle, FileCheck,
  Calendar, ArrowRight, ChevronDown, Star, Check, Compass
} from "lucide-react";
import FormLayout from "../components/FormLayout";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const INITIAL_MOCK_USER_SKILLS = [
  "React", "JavaScript", "Tailwind CSS", "HTML", "Git"
];

const getAuthToken = () =>
  localStorage.getItem("careerFluxToken") ||
  sessionStorage.getItem("careerFluxToken") ||
  localStorage.getItem("token") ||
  sessionStorage.getItem("token");

// ==========================================
// HELPERS
// ==========================================

const getImageUrl = (url) => {
  if (!url || typeof url !== "string") return "";
  return url.trim();
};


const normalizeApplication = (item) => {
  const rawJob =
    item?.job && typeof item.job === "object"
      ? item.job
      : {};

  const rawCompany =
    item?.company && typeof item.company === "object"
      ? item.company
      : {};

  const backendStatus = item?.status || "New";

  const statusMap = {
    New: "Applied",
    Applied: "Applied",
    "Under Review": "Under Review",
    Shortlisted: "Shortlisted",
    Accepted: "Accepted",
    Rejected: "Rejected",
    Withdrawn: "Withdrawn",
  };

  // Job ID
  const jobId =
    item?.jobId ||
    item?.job_id ||
    rawJob.job_id ||
    rawJob._id ||
    rawJob.id ||
    "";

  // Job title
  const jobTitle =
    rawJob.job_title ||
    rawJob.title ||
    item?.jobTitle ||
    item?.job_title ||
    (typeof item?.job === "string" ? item.job : "") ||
    "Job no longer available";

  // Company name
  const companyName =
    rawCompany.company_name ||
    rawCompany.companyName ||
    rawCompany.name ||
    item?.companyName ||
    item?.company_name ||
    (typeof item?.company === "string" ? item.company : "") ||
    "Company";

  // Company logo
  const companyLogo = getImageUrl(
    rawCompany.logo ||
    rawCompany.logoUrl ||
    rawCompany.logo_url ||
    rawCompany.companyLogo ||
    rawCompany.company_logo ||
    item?.companyLogo ||
    item?.companyLogoUrl ||
    item?.company_logo ||
    item?.logo ||
    ""
  );

  // Job description
  const jobDescription =
    rawJob.description ||
    rawJob.jobDescription ||
    rawJob.job_description ||
    item?.jobDescription ||
    item?.job_description ||
    item?.description ||
    "";

  // Application date
  const appliedAt =
    item?.appliedAt ||
    item?.applied_date ||
    item?.createdAt ||
    item?.created_at ||
    "";

  // Required skills
  const requiredSkills =
    rawJob.required_skills ||
    rawJob.skills ||
    item?.skills ||
    [];

  return {
    application_id: String(
      item?.application_id ||
      item?.id ||
      item?._id ||
      ""
    ),

    status: statusMap[backendStatus] || backendStatus,

    applied_date: appliedAt,

    updated_at:
      item?.updated_at ||
      item?.updatedAt ||
      item?.updated_at ||
      appliedAt,

    job: {
      job_id: String(jobId),

      job_title: jobTitle,

      description: jobDescription,

      location:
        rawJob.location ||
        item?.location ||
        "Not specified",

      experience_required:
        rawJob.experience_required ||
        rawJob.experienceRequired ||
        rawJob.experience ||
        item?.experienceRequired ||
        item?.jobExperience ||
        item?.experience ||
        "Not specified",

      qualification:
        rawJob.qualification ||
        item?.qualification ||
        "Not specified",

      job_type:
        rawJob.jobType ||
        rawJob.job_type ||
        item?.jobType ||
        item?.job_type ||
        "",

      work_mode:
        rawJob.workMode ||
        rawJob.work_mode ||
        item?.workMode ||
        item?.work_mode ||
        "",

      salary:
        rawJob.salary ||
        item?.salary ||
        "",

      vacancies:
        rawJob.vacancies ||
        item?.vacancies ||
        "",

      deadline:
        rawJob.deadline ||
        item?.deadline ||
        null,

      is_active:
        rawJob.is_active !== undefined
          ? rawJob.is_active
          : rawJob.status
            ? rawJob.status === "open"
            : true,

      required_skills: Array.isArray(requiredSkills)
        ? requiredSkills
        : [],
    },

    company: {
      company_name: companyName,

      logo: companyLogo,

      industry:
        rawCompany.industry ||
        rawCompany.category ||
        item?.companyIndustry ||
        "",

      location:
        rawCompany.location ||
        rawCompany.address ||
        "",

      website:
        rawCompany.website ||
        rawCompany.websiteUrl ||
        "",

      employer_id:
        rawCompany.employer_id ||
        rawCompany.employerId ||
        item?.employer ||
        item?.employer_id ||
        "",
    },

    name:
      item?.name ||
      item?.applicantName ||
      "",

    email:
      item?.email ||
      item?.applicantEmail ||
      "",

    image:
      item?.image ||
      item?.profileImage ||
      "",

    university:
      item?.university ||
      "Not specified",

    experience:
      item?.experience ||
      "Not specified",

    interview:
      item?.interview ||
      null,
  };
};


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
    "bg-stone-100 text-stone-800 ring-stone-200",
  ];

  return colors[Math.abs(hash) % colors.length];
};

const formatDate = (dateStr) => {
  if (!dateStr) return "Not available";

  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const formatDateTime = (dateStr) => {
  if (!dateStr) return "";

  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "";

  return (
    date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    }) +
    " · " +
    date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    })
  );
};

// ==========================================
// AVATAR WITH COMPANY LOGO SUPPORT
// ==========================================

const Avatar = ({
  name = "",
  image = "",
  size = "w-10 h-10 text-sm",
}) => {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();

  const colorClass = stringToColorHash(name);

  return (
    <div
      className={`${size} relative overflow-hidden rounded-xl flex items-center justify-center font-bold shrink-0 ring-1 ring-black/5 ${colorClass}`}
    >
      <span>{initials || "CF"}</span>

      {image && (
        <img
          src={image}
          alt={`${name} logo`}
          className="absolute inset-0 h-full w-full rounded-xl bg-white object-contain"
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
        />
      )}
    </div>
  );
};

// ==========================================
// TOAST
// ==========================================

const Toast = ({ message, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(onClose, 4000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div
      role="status"
      className="fixed bottom-6 right-6 z-[70] flex items-center gap-3 bg-stone-900 text-white px-4 py-3 rounded-xl shadow-floating text-sm font-medium"
    >
      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
      <span>{message}</span>
      <button onClick={onClose} aria-label="Close notification">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};

// ==========================================
// MODAL
// ==========================================

const Modal = ({
  isOpen,
  onClose,
  title,
  children,
  maxWidth = "max-w-md",
}) => {
  const modalRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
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
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-sm">
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        className={`bg-white rounded-2xl shadow-floating w-full ${maxWidth} overflow-hidden border border-slate-100 flex flex-col max-h-[90vh]`}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-stone-900">
            {title}
          </h2>

          <button
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-400 hover:bg-stone-50"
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
// STATUS
// ==========================================

const STATUS_BADGE = {
  Applied: {
    icon: FileCheck,
    cls: "bg-brand-50 text-brand-600 ring-brand-200",
  },
  "Under Review": {
    icon: Clock,
    cls: "bg-brand-100 text-brand-800 ring-brand-300",
  },
  Shortlisted: {
    icon: Star,
    cls: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  },
  Accepted: {
    icon: CheckCircle2,
    cls: "bg-emerald-600 text-white ring-emerald-600",
  },
  Rejected: {
    icon: XCircle,
    cls: "bg-brand-200 text-brand-900 ring-brand-300",
  },
  Withdrawn: {
    icon: X,
    cls: "bg-stone-100 text-stone-600 ring-stone-200",
  },
};

const StatusBadge = ({ status }) => {
  const cfg = STATUS_BADGE[status] || STATUS_BADGE.Applied;
  const Icon = cfg.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${cfg.cls}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      {status}
    </span>
  );
};

const STEP_TONE = {
  Applied: {
    icon: FileCheck,
    cls: "bg-brand-50 text-brand-600 border-brand-300",
    text: "text-brand-600",
  },
  "Under Review": {
    icon: Clock,
    cls: "bg-brand-100 text-brand-800 border-brand-300",
    text: "text-brand-800",
  },
  Shortlisted: {
    icon: Star,
    cls: "bg-emerald-50 text-emerald-700 border-emerald-300",
    text: "text-emerald-700",
  },
  Accepted: {
    icon: CheckCircle2,
    cls: "bg-emerald-600 text-white border-emerald-600",
    text: "text-emerald-700",
  },
  Rejected: {
    icon: XCircle,
    cls: "bg-brand-200 text-brand-900 border-brand-400",
    text: "text-brand-800",
  },
  Withdrawn: {
    icon: X,
    cls: "bg-stone-100 text-stone-600 border-stone-300",
    text: "text-stone-600",
  },
};

const ProgressStepper = ({ app }) => {
  const status = app.status;
  const terminal = status === "Rejected" || status === "Withdrawn";

  let steps;

  if (terminal) {
    steps = [
      { key: "Applied", label: "Applied", date: app.applied_date },
      {
        key: status,
        label: status === "Rejected" ? "Not selected" : "Withdrawn",
        date: app.updated_at,
      },
    ];
  } else {
    const base = ["Applied", "Under Review", "Shortlisted"];

    if (status === "Accepted") base.push("Accepted");

    steps = base.map((label) => ({
      key: label,
      label,
      date: label === "Applied" ? app.applied_date : null,
    }));
  }

  const currentIndex = terminal
    ? 1
    : Math.max(0, steps.findIndex((s) => s.key === status));

  return (
    <ol className="flex w-full items-start">
      {steps.map((step, i) => {
        const isDone = i < currentIndex;
        const isCurrent = i === currentIndex;
        const tone = STEP_TONE[step.key] || STEP_TONE.Applied;
        const Icon = tone.icon;
        const isLast = i === steps.length - 1;

        return (
          <li
            key={step.key}
            className="relative flex flex-1 flex-col items-center px-1 text-center"
          >
            {!isLast && (
              <span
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
                <Check className="h-4 w-4" />
              ) : isCurrent ? (
                <Icon className="h-4 w-4" />
              ) : (
                <span className="h-1.5 w-1.5 rounded-full bg-stone-300" />
              )}
            </span>

            <p
              className={`mt-2.5 text-xs sm:text-sm ${
                isCurrent
                  ? "font-semibold text-stone-900"
                  : isDone
                    ? "font-medium text-stone-700"
                    : "font-medium text-stone-400"
              }`}
            >
              {step.label}
            </p>

            <p
              className={`mt-0.5 text-[11px] ${
                isCurrent ? `font-medium ${tone.text}` : "text-stone-400"
              }`}
            >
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
      <Icon className="h-4 w-4" />
    </span>

    <div className="min-w-0">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
        {label}
      </p>
      <p className="text-sm font-semibold text-stone-900 break-words">
        {value || "Not specified"}
      </p>
      {hint && <p className="text-[11px] text-stone-400">{hint}</p>}
    </div>
  </div>
);

// ==========================================
// APPLICATION DETAILS MODAL
// ==========================================

const ApplicationDetailsModal = ({
  app,
  isOpen,
  onClose,
  userSkills,
  onNavigate,
  onReportClick,
}) => {
  const closeButtonRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    const focusTimer = setTimeout(
      () => closeButtonRef.current?.focus(),
      50
    );

    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [isOpen, onClose]);

  if (!isOpen || !app) return null;

  const job = app.job || {};
  const company = app.company || {};
  const requiredSkills = Array.isArray(job.required_skills)
    ? job.required_skills
    : [];

  const hasSkill = (skill) =>
    userSkills.some(
      (us) => us.toLowerCase() === String(skill).toLowerCase()
    );

  const missingSkills = requiredSkills.filter((s) => !hasSkill(s));
  const matchedCount = requiredSkills.length - missingSkills.length;

  const matchPercent = requiredSkills.length
    ? Math.round((matchedCount / requiredSkills.length) * 100)
    : 0;

  const wasUpdated =
    app.updated_at && app.updated_at !== app.applied_date;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-stone-900/40 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-floating"
      >
        <div className="flex items-start justify-between gap-4 border-b border-stone-100 px-6 py-5 sm:px-8">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar
              name={company.company_name}
              image={company.logo}
              size="w-14 h-14 text-lg"
            />

            <div className="min-w-0 space-y-1.5">
              <h2 className="truncate text-lg font-bold text-stone-900 sm:text-xl">
                {job.job_title}
              </h2>

              <p className="flex items-center gap-1.5 truncate text-sm text-stone-500">
                <Building2 className="h-4 w-4 shrink-0" />
                {company.company_name}
                {company.industry ? ` · ${company.industry}` : ""}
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
              className="flex h-9 w-9 items-center justify-center rounded-xl text-stone-400 hover:bg-stone-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto bg-stone-50/50 px-6 py-6 sm:px-8">
          <section className="rounded-2xl border border-stone-200/80 bg-white px-4 py-5 sm:px-6">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                Application progress
              </h3>

              <span className="sm:hidden">
                <StatusBadge status={app.status} />
              </span>
            </div>

            <ProgressStepper app={app} />

            {app.status === "Rejected" && (
              <p className="mt-5 rounded-xl bg-brand-50 px-4 py-3 text-xs text-brand-800">
                The employer decided to move forward with other candidates.
                Closing the skill gaps below can strengthen your next application.
              </p>
            )}
          </section>

          {app.interview && (
            <section className="flex flex-col gap-3 rounded-2xl border border-brand-200 bg-brand-50/60 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-brand-600">
                  <CalendarCheck className="h-4 w-4" />
                </span>

                <div>
                  <p className="text-sm font-semibold text-brand-800">
                    Interview invitation ·{" "}
                    {formatDateTime(app.interview.interview_date)}
                  </p>
                  <p className="text-xs text-brand-900/80">
                    {app.interview.message_details}
                  </p>
                </div>
              </div>

              <button
                onClick={() => onNavigate("Interviews")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-brand-200 bg-white px-3.5 py-2 text-xs font-semibold text-brand-700"
              >
                View invitation <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </section>
          )}

          <div className="grid gap-6 md:grid-cols-5">
            <section className="space-y-4 md:col-span-3">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                Job overview
              </h3>

              <div className="grid gap-3 sm:grid-cols-2">
                <InfoTile
                  icon={MapPin}
                  label="Location"
                  value={job.location}
                />

                <InfoTile
                  icon={Briefcase}
                  label="Experience"
                  value={job.experience_required}
                />

                <InfoTile
                  icon={Briefcase}
                  label="Job type"
                  value={job.job_type}
                />

                <InfoTile
                  icon={Building2}
                  label="Work mode"
                  value={job.work_mode}
                />

                <InfoTile
                  icon={Briefcase}
                  label="Salary"
                  value={job.salary}
                />

                <InfoTile
                  icon={Calendar}
                  label="Qualification"
                  value={job.qualification}
                />

                <div className="sm:col-span-2">
                  <InfoTile
                    icon={Calendar}
                    label="Applied on"
                    value={formatDate(app.applied_date)}
                    hint={
                      wasUpdated
                        ? `Last updated ${formatDate(app.updated_at)}`
                        : undefined
                    }
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-5">
                <h4 className="mb-1.5 text-sm font-semibold text-stone-900">
                  Description
                </h4>

                <p className="whitespace-pre-line text-sm leading-relaxed text-stone-600">
                  {job.description || "No description available."}
                </p>
              </div>
            </section>

            <section className="space-y-4 md:col-span-2">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                Skill match
              </h3>

              <div className="space-y-4 rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-5">
                <div>
                  <p className="text-3xl font-black text-stone-900">
                    {matchPercent}%
                  </p>
                  <p className="mt-1.5 text-xs text-stone-500">
                    {matchedCount} of {requiredSkills.length} skills matched
                  </p>
                </div>

                <div className="h-2 w-full overflow-hidden rounded-full bg-stone-100">
                  <div
                    className="h-full rounded-full bg-brand-500 transition-all"
                    style={{ width: `${matchPercent}%` }}
                  />
                </div>

                {requiredSkills.length === 0 ? (
                  <p className="text-xs text-stone-500">
                    No required skills listed for this job.
                  </p>
                ) : (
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
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                            ) : (
                              <span className="h-4 w-4 shrink-0 rounded-full border-2 border-brand-300" />
                            )}

                            <span className="truncate font-medium text-stone-700">
                              {skill}
                            </span>
                          </span>

                          {matched ? (
                            <span className="font-semibold text-emerald-700">
                              Matched
                            </span>
                          ) : (
                            <button
                              onClick={() =>
                                onNavigate("Career Roadmap", {
                                  focusSkills: [skill],
                                })
                              }
                              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-600"
                            >
                              <Compass className="h-3.5 w-3.5" />
                              Roadmap
                            </button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}

                {missingSkills.length > 1 && (
                  <button
                    onClick={() =>
                      onNavigate("Career Roadmap", {
                        focusSkills: missingSkills,
                      })
                    }
                    className="flex w-full items-center justify-center gap-1.5 rounded-full bg-brand-50 px-3 py-2.5 text-xs font-bold text-brand-600"
                  >
                    <Compass className="h-3.5 w-3.5" />
                    Roadmap for {missingSkills.length} missing skills
                  </button>
                )}
              </div>
            </section>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 bg-white px-6 py-4 sm:px-8">
          <button
            onClick={() => onReportClick(app)}
            className="rounded-lg px-3 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-100"
          >
            Report company
          </button>

          <button
            onClick={() =>
              onNavigate("Find Jobs", { jobId: job.job_id })
            }
            className="rounded-xl bg-brand-500 px-5 py-2.5 text-xs font-semibold text-white hover:bg-brand-600"
          >
            View job posting
          </button>
        </div>
      </div>
    </div>
  );
};

// ==========================================
// APPLICATION ROW
// ==========================================

const ApplicationRow = ({ app, onRowClick }) => {
  const job = app.job || {};
  const company = app.company || {};

  const wasUpdated =
    app.updated_at && app.updated_at !== app.applied_date;

  return (
    <button
      type="button"
      onClick={() => onRowClick(app)}
      className="group grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-4 rounded-2xl border border-stone-200/80 bg-white px-5 py-4 text-left shadow-2xs transition-all hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md md:grid-cols-[minmax(0,1fr)_160px_200px_32px] md:py-5"
    >
      <div className="col-span-2 flex min-w-0 items-center gap-4 md:col-span-1">
        <Avatar
          name={company.company_name}
          image={company.logo}
          size="w-12 h-12 text-base"
        />

        <div className="min-w-0 space-y-1.5">
          <span className="block truncate text-[15px] font-semibold text-stone-900 group-hover:text-brand-600">
            {job.job_title}
          </span>

          <div className="flex min-w-0 items-center gap-1.5 text-xs text-stone-500">
            <Building2 className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{company.company_name}</span>
            <span className="text-stone-300">•</span>
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              {job.location || "Not specified"}
            </span>
          </div>
        </div>
      </div>

      <div className="text-xs">
        <p className="text-sm font-medium text-stone-800">
          <span className="font-normal text-stone-400 md:hidden">
            Applied{" "}
          </span>
          {formatDate(app.applied_date)}
        </p>

        {wasUpdated && (
          <p className="mt-0.5 text-[11px] text-stone-400">
            Updated {formatDate(app.updated_at)}
          </p>
        )}
      </div>

      <div className="flex flex-col items-end gap-1.5 md:items-start">
        <StatusBadge status={app.status} />
      </div>

      <div className="hidden justify-end md:flex">
        <span className="flex h-8 w-8 items-center justify-center rounded-full text-stone-400 group-hover:bg-brand-50 group-hover:text-brand-600">
          <ChevronRight className="h-4 w-4" />
        </span>
      </div>
    </button>
  );
};

// ==========================================
// SORT DROPDOWN
// ==========================================

const SORT_OPTIONS = [
  "Newest applied",
  "Oldest applied",
  "Recently updated",
];

const SortDropdown = ({ value, onChange }) => {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const buttonRef = useRef(null);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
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
      <span className="hidden text-sm text-stone-500 sm:inline">
        Sort by:
      </span>

      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="flex h-10 min-w-[10.5rem] items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white px-4 text-sm font-medium text-stone-900"
      >
        <span>{value}</span>
        <ChevronDown
          className={`h-4 w-4 text-stone-500 transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          className="absolute right-0 top-full z-30 mt-2 w-56 rounded-2xl border border-stone-200 bg-white p-2 shadow-lg"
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
                  className={`flex w-full items-center justify-between rounded-xl px-4 py-2.5 text-left text-sm ${
                    selected
                      ? "bg-stone-100 font-bold text-brand-700"
                      : "font-medium text-stone-700 hover:bg-stone-50"
                  }`}
                >
                  {option}
                  {selected && (
                    <Check className="h-4 w-4 text-brand-600" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

// ==========================================
// MAIN PAGE COMPONENT
// ==========================================

export default function JobSeekerApplication({
  userSkills = INITIAL_MOCK_USER_SKILLS,
  onNavigate: propOnNavigate,
  onReport,
}) {
  const outlet = useOutletContext() || {};

  const onNavigate =
    propOnNavigate ||
    outlet.onNavigate ||
    ((label, params) => console.log("Navigate:", label, params));

  const [applications, setApplications] = useState([]);
  const [applicationsLoading, setApplicationsLoading] = useState(true);
  const [applicationsError, setApplicationsError] = useState("");

  const [selectedStatusTab, setSelectedStatusTab] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState("Newest applied");
  const [selectedAppId, setSelectedAppId] = useState(null);

  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [appToReport, setAppToReport] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  // ==========================================
  // FETCH APPLICATIONS
  // ==========================================

  const fetchApplications = useCallback(async () => {
    try {
      setApplicationsLoading(true);
      setApplicationsError("");

      const token = getAuthToken();

      if (!token) {
        throw new Error("Please login again to view your applications.");
      }

      const response = await fetch(
        `${API_BASE_URL}/api/applications/my`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to load applications."
        );
      }

      const applicationList = Array.isArray(data)
        ? data
        : Array.isArray(data.applications)
          ? data.applications
          : [];

      const formattedApplications =
        applicationList.map(normalizeApplication);

      setApplications(formattedApplications);
    } catch (error) {
      console.error("My Applications Error:", error);
      setApplicationsError(error.message);
      setApplications([]);
    } finally {
      setApplicationsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  // ==========================================
  // SELECTED APPLICATION
  // ==========================================

  const selectedApp = useMemo(
    () =>
      applications.find(
        (a) => a.application_id === selectedAppId
      ) || null,
    [applications, selectedAppId]
  );

  // ==========================================
  // STATUS TABS
  // ==========================================

  const tabList = useMemo(() => {
    const counts = {
      All: applications.length,
      Applied: applications.filter(
        (a) => a.status === "Applied"
      ).length,
      "Under Review": applications.filter(
        (a) => a.status === "Under Review"
      ).length,
      Shortlisted: applications.filter(
        (a) => a.status === "Shortlisted"
      ).length,
      Accepted: applications.filter(
        (a) => a.status === "Accepted"
      ).length,
      Rejected: applications.filter(
        (a) => a.status === "Rejected"
      ).length,
      Withdrawn: applications.filter(
        (a) => a.status === "Withdrawn"
      ).length,
    };

    const baseTabs = [
      "All",
      "Applied",
      "Under Review",
      "Shortlisted",
      "Rejected",
    ];

    if (counts.Accepted > 0) {
      baseTabs.splice(4, 0, "Accepted");
    }

    if (counts.Withdrawn > 0) {
      baseTabs.push("Withdrawn");
    }

    return baseTabs.map((tab) => ({
      label: tab,
      count: counts[tab] || 0,
    }));
  }, [applications]);

  // ==========================================
  // FILTER & SORT
  // ==========================================

  const filteredApplications = useMemo(() => {
    return applications
      .filter((app) => {
        const matchesTab =
          selectedStatusTab === "All" ||
          app.status === selectedStatusTab;

        const q = searchQuery.toLowerCase().trim();

        const matchesSearch =
          !q ||
          app.job?.job_title?.toLowerCase().includes(q) ||
          app.company?.company_name?.toLowerCase().includes(q);

        return matchesTab && matchesSearch;
      })
      .sort((a, b) => {
        if (sortOrder === "Newest applied") {
          return (
            new Date(b.applied_date || 0) -
            new Date(a.applied_date || 0)
          );
        }

        if (sortOrder === "Oldest applied") {
          return (
            new Date(a.applied_date || 0) -
            new Date(b.applied_date || 0)
          );
        }

        if (sortOrder === "Recently updated") {
          return (
            new Date(b.updated_at || 0) -
            new Date(a.updated_at || 0)
          );
        }

        return 0;
      });
  }, [applications, selectedStatusTab, searchQuery, sortOrder]);

  // ==========================================
  // REPORT HANDLER
  // ==========================================

  const handleReportSubmit = (values) => {
    if (onReport && appToReport) {
      onReport({
        employer_id: appToReport.company?.employer_id,
        job_id: appToReport.job?.job_id,
        ...values,
      });
    }

    setReportModalOpen(false);
    setAppToReport(null);

    setToastMessage(
      "Company reported successfully. Our trust & safety team will review."
    );
  };

  // ==========================================
  // UI
  // ==========================================

  return (
    <>
      <div className="space-y-6 max-w-7xl mx-auto pb-12 font-sans">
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

            <form
              onSubmit={(e) => e.preventDefault()}
              className="mx-auto w-full max-w-xl"
            >
              <div className="flex w-full items-center gap-2 rounded-2xl border border-stone-200 bg-white p-2 shadow-sm">
                <div className="flex min-w-0 flex-1 items-center rounded-xl border border-stone-200 bg-stone-50/50 px-4 py-2.5">
                  <Search
                    size={16}
                    className="mr-3 shrink-0 text-slate-400"
                  />

                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search job title or company..."
                    className="w-full min-w-0 bg-transparent text-xs font-semibold text-slate-800 outline-none placeholder:text-slate-400"
                  />

                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      aria-label="Clear search"
                      className="ml-2 rounded-md p-1 text-stone-400 hover:bg-stone-200"
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-500 text-white hover:bg-brand-600"
                >
                  <Search size={18} />
                </button>
              </div>
            </form>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              {tabList.map((tab) => {
                const isActive = selectedStatusTab === tab.label;

                return (
                  <button
                    key={tab.label}
                    type="button"
                    onClick={() => setSelectedStatusTab(tab.label)}
                    className={`inline-flex items-center gap-1.5 rounded-2xl border px-3.5 py-2 text-xs font-semibold transition-all ${
                      isActive
                        ? "border-brand-500 bg-brand-50 text-brand-700 shadow-xs"
                        : "border-stone-200 bg-stone-50/50 text-slate-700 hover:bg-white"
                    }`}
                  >
                    <span>{tab.label}</span>

                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                        isActive
                          ? "bg-brand-500 text-white"
                          : "bg-stone-200/70 text-stone-600"
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}

              <SortDropdown
                value={sortOrder}
                onChange={setSortOrder}
              />
            </div>
          </div>
        </section>

        {/* APPLICATIONS LIST */}

        <div>
          {applicationsLoading ? (
            <div className="rounded-2xl border border-stone-200 bg-white px-6 py-16 text-center">
              <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-4 border-stone-200 border-t-brand-500" />
              <p className="text-sm font-semibold text-stone-600">
                Loading your applications...
              </p>
            </div>
          ) : applicationsError ? (
            <div className="rounded-2xl border border-red-200 bg-white px-6 py-12 text-center">
              <AlertTriangle className="mx-auto mb-3 h-8 w-8 text-red-500" />

              <h3 className="text-sm font-bold text-red-600">
                Unable to load applications
              </h3>

              <p className="mt-2 text-xs text-stone-500">
                {applicationsError}
              </p>

              <button
                onClick={fetchApplications}
                className="mt-4 rounded-xl bg-brand-500 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-600"
              >
                Try again
              </button>
            </div>
          ) : filteredApplications.length === 0 ? (
            <div className="space-y-4 rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-16 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 ring-1 ring-brand-200">
                {applications.length === 0 ? (
                  <Briefcase className="h-6 w-6" />
                ) : (
                  <Search className="h-6 w-6" />
                )}
              </div>

              <div className="mx-auto max-w-sm space-y-1">
                <h3 className="text-sm font-bold text-slate-900">
                  {applications.length === 0
                    ? "You haven't applied to any job yet"
                    : "No matching applications found"}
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
                    className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-600"
                  >
                    Browse Jobs
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      setSelectedStatusTab("All");
                      setSearchQuery("");
                    }}
                    className="rounded-xl bg-stone-100 px-4 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-200"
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
                      onRowClick={(item) =>
                        setSelectedAppId(item.application_id)
                      }
                    />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* APPLICATION DETAILS */}

      <ApplicationDetailsModal
        app={selectedApp}
        isOpen={Boolean(selectedApp)}
        onClose={() => setSelectedAppId(null)}
        userSkills={userSkills}
        onNavigate={onNavigate}
        onReportClick={(app) => {
          setAppToReport(app);
          setReportModalOpen(true);
        }}
      />

      {/* REPORT COMPANY MODAL */}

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
                  { label: "Other", value: "Other" },
                ],
              },
              {
                name: "description",
                label: "Details",
                type: "textarea",
                placeholder:
                  "Provide additional details (between 10 and 500 characters)...",
                minLength: 10,
                maxLength: 500,
              },
            ]}
            onSubmit={handleReportSubmit}
          />
        </div>
      </Modal>

      {toastMessage && (
        <Toast
          message={toastMessage}
          onClose={() => setToastMessage(null)}
        />
      )}
    </>
  );
}
