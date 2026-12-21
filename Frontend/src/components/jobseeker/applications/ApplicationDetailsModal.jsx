
import { useEffect, useRef } from "react";
import {
  ArrowRight,
  Briefcase,
  Building2,
  Calendar,
  CalendarCheck,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  FileCheck,
  MapPin,
  Star,
  X,
  XCircle,
} from "lucide-react";
import {
  formatDate,
  formatDateTime,
} from "../../../utils/applicationUtils";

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

export const ApplicationAvatar = ({
  name = "",
  image = "",
  size = "w-10 h-10 text-sm",
}) => {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();

  const colorClass = stringToColorHash(name);

  return (
    <div
      className={`${size} relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl font-bold ring-1 ring-black/5 ${colorClass}`}
    >
      <span>{initials || "CF"}</span>

      {image && (
        <img
          src={image}
          alt={`${name} logo`}
          className="absolute inset-0 h-full w-full rounded-xl bg-white object-contain"
          onError={(event) => {
            event.currentTarget.style.display = "none";
          }}
        />
      )}
    </div>
  );
};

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

export const ApplicationStatusBadge = ({ status }) => {
  const config = STATUS_BADGE[status] || STATUS_BADGE.Applied;
  const Icon = config.icon;

  const displayStatus =
    status === "Accepted" ? "Hired" : status;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${config.cls}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      {displayStatus}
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

function ProgressStepper({ app }) {
  const status = app.status;

  const terminal =
    status === "Rejected" || status === "Withdrawn";

  // Applied is completed after a successful application.
  const appliedDone = [
    "Applied",
    "Under Review",
    "Shortlisted",
    "Accepted",
  ].includes(status);

  // Shortlisted is completed ONLY when employer shortlists.
  const shortlistedDone = [
    "Shortlisted",
    "Accepted",
  ].includes(status);

  // Hired is completed ONLY when backend status is Accepted.
  const hiredDone = status === "Accepted";

  // Rejected / Withdrawn progress
  if (terminal) {
    const steps = [
      {
        key: "Applied",
        label: "Applied",
        done: true,
        message: app.applied_date
          ? formatDate(app.applied_date)
          : "Completed",
      },
      {
        key: status,
        label:
          status === "Rejected"
            ? "Not selected"
            : "Withdrawn",
        done: false,
        message: app.updated_at
          ? formatDate(app.updated_at)
          : "Application closed",
      },
    ];

    return (
      <ol className="flex w-full items-start">
        {steps.map((step, index) => {
          const tone =
            STEP_TONE[step.key] || STEP_TONE.Applied;
          const Icon = tone.icon;
          const isLast = index === steps.length - 1;

          return (
            <li
              key={step.key}
              className="relative flex flex-1 flex-col items-center px-1 text-center"
            >
              {!isLast && (
                <span className="absolute left-[calc(50%+24px)] top-4 h-0.5 w-[calc(100%-48px)] -translate-y-1/2 rounded-full bg-brand-500" />
              )}

              <span
                className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 ${
                  step.done
                    ? "border-brand-500 bg-brand-500 text-white"
                    : tone.cls
                }`}
              >
                {step.done ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Icon className="h-4 w-4" />
                )}
              </span>

              <p className="mt-2.5 text-xs font-semibold text-stone-900 sm:text-sm">
                {step.label}
              </p>

              <p
                className={`mt-0.5 text-[11px] ${
                  step.done
                    ? "font-medium text-brand-600"
                    : tone.text
                }`}
              >
                {step.message}
              </p>
            </li>
          );
        })}
      </ol>
    );
  }

  // Normal progress: Applied -> Shortlisted -> Hired
  const steps = [
    {
      key: "Applied",
      label: "Applied",
      done: appliedDone,
      message:
        status === "Applied"
          ? "Application Submitted"
          : status === "Under Review"
            ? "Application Under Review"
            : app.applied_date
              ? formatDate(app.applied_date)
              : "Completed",
    },
    {
      key: "Shortlisted",
      label: "Shortlisted",
      done: shortlistedDone,
      message: shortlistedDone
        ? "Selected for Next Stage"
        : "Awaiting Shortlisting",
    },
    {
      key: "Accepted",
      label: "Hired",
      done: hiredDone,
      message: hiredDone
        ? "Congratulations! You've Been Hired"
        : "Pending",
    },
  ];

  return (
    <ol className="flex w-full items-start">
      {steps.map((step, index) => {
        const tone =
          STEP_TONE[step.key] || STEP_TONE.Applied;

        const isLast = index === steps.length - 1;

        // Line fills when the step on its left is completed.
        const lineDone =
          index === 0
            ? appliedDone
            : index === 1
              ? shortlistedDone
              : false;

        return (
          <li
            key={step.key}
            className="relative flex flex-1 flex-col items-center px-1 text-center"
          >
            {!isLast && (
              <span
                className={`absolute left-[calc(50%+24px)] top-4 h-0.5 w-[calc(100%-48px)] -translate-y-1/2 rounded-full transition-colors duration-300 ${
                  lineDone
                    ? "bg-brand-500"
                    : "bg-stone-200"
                }`}
              />
            )}

            <span
              className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 transition-colors duration-300 ${
                step.done
                  ? "border-brand-500 bg-brand-500 text-white"
                  : "border-stone-200 bg-white text-stone-300"
              }`}
            >
              {step.done ? (
                <Check className="h-4 w-4" />
              ) : (
                <span className="h-1.5 w-1.5 rounded-full bg-stone-300" />
              )}
            </span>

            <p
              className={`mt-2.5 text-xs sm:text-sm ${
                step.done
                  ? "font-semibold text-stone-700"
                  : "font-medium text-stone-400"
              }`}
            >
              {step.label}
            </p>

            <p
              className={`mt-0.5 text-[11px] ${
                step.done
                  ? "font-medium text-brand-600"
                  : "text-stone-400"
              }`}
            >
              {step.message}
            </p>
          </li>
        );
      })}
    </ol>
  );
}

function InfoTile({ icon: Icon, label, value, hint }) {
  return (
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

        {hint && (
          <p className="text-[11px] text-stone-400">{hint}</p>
        )}
      </div>
    </div>
  );
}

export default function ApplicationDetailsModal({
  app,
  isOpen,
  onClose,
  userSkills,
  onNavigate,
}) {
  const closeButtonRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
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
      (userSkill) =>
        userSkill.toLowerCase() === String(skill).toLowerCase()
    );

  const missingSkills = requiredSkills.filter(
    (skill) => !hasSkill(skill)
  );

  const matchedCount =
    requiredSkills.length - missingSkills.length;

  const matchPercent = requiredSkills.length
    ? Math.round(
        (matchedCount / requiredSkills.length) * 100
      )
    : 0;

  const wasUpdated =
    app.updated_at && app.updated_at !== app.applied_date;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-stone-900/40 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-floating"
      >
        <div className="flex items-start justify-between gap-4 border-b border-stone-100 px-6 py-5 sm:px-8">
          <div className="flex min-w-0 items-center gap-4">
            <ApplicationAvatar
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
              <ApplicationStatusBadge status={app.status} />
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
                <ApplicationStatusBadge status={app.status} />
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
            onClick={() => onNavigate("Reports & Complaints")}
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
}
