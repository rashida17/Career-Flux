//Created JobDetailsDrawer.jsx for the existing drawer and its directly related helpers.
import { useEffect, useRef } from "react";
import {
  BadgeCheck,
  Banknote,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Compass,
  Flag,
  Loader2,
  MapPin,
  Sparkles,
  X,
} from "lucide-react";
import LogoAvatar from "../../LogoAvatar";
import { daysLeft } from "../../../features/jobs/jobMatching";

const MATCH_STYLE = {
  Strong: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  Medium: "bg-amber-50 text-amber-800 ring-amber-200",
  Weak: "bg-slate-100 text-slate-700 ring-slate-200",
};

function Pill({ className = "", icon: Icon, children, title }) {
  return (
    <span
      title={title}
      className={`inline-flex h-6 shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 text-xs font-semibold ring-1 ring-inset ${className}`}
    >
      {Icon && <Icon size={12} aria-hidden="true" />}
      {children}
    </span>
  );
}

const MatchPill = ({ label }) => (
  <Pill
    className={MATCH_STYLE[label] || MATCH_STYLE.Weak}
    icon={Sparkles}
    title="Match with your profile"
  >
    {label} match
  </Pill>
);

const closesText = (job) => {
  const d = daysLeft(job);

  return d <= 0
    ? "Closes today"
    : d === 1
      ? "Closes tomorrow"
      : `Closes in ${d} days`;
};

function Section({ title, children }) {
  return (
    <section className="border-t border-slate-100 py-5 first:border-t-0 first:pt-0">
      <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500">
        {title}
      </h3>

      {children}
    </section>
  );
}

export default function JobDetailsDrawer({
  job,
  m,
  applied,
  applying,
  reason,
  aiWritten,
  profileReady,
  onClose,
  onApply,
  onReport,
  onNavigate,
  primaryButtonClass,
  ghostButtonClass,
}) {
  const closeRef = useRef(null);

  useEffect(() => {
    if (!job) return;

    closeRef.current?.focus();

    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, [job, onClose]);

  if (!job) return null;

  const d = daysLeft(job);
  const req = job.requiredSkills || [];
  const pct = req.length
    ? Math.round((m.matched.length / req.length) * 100)
    : 0;

  return (
    <div
      className="fixed inset-0 z-50"
      role="dialog"
      aria-modal="true"
      aria-label={`${job.title} details`}
    >
      <button
        type="button"
        aria-label="Close details"
        onClick={onClose}
        tabIndex={-1}
        className="absolute inset-0 bg-slate-900/40"
      />

      <aside className="absolute right-0 top-0 flex h-full w-full max-w-lg flex-col bg-white shadow-floating">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 p-6">
          <div className="flex min-w-0 items-start gap-3">
            <LogoAvatar job={job} />

            <div className="min-w-0">
              <h2 className="text-lg font-extrabold leading-tight text-slate-900">
                {job.title}
              </h2>

              <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-sm text-slate-500">
                {job.company}

                {job.verified && (
                  <BadgeCheck
                    size={15}
                    className="text-emerald-600"
                    aria-label="Verified company"
                  />
                )}

                <span aria-hidden="true">·</span>
                {job.industry}
              </p>

              <div className="mt-2 flex flex-wrap gap-2">
                {profileReady && <MatchPill label={m.label} />}

                {applied && (
                  <Pill
                    className="bg-emerald-50 text-emerald-800 ring-emerald-200"
                    icon={CheckCircle2}
                  >
                    Applied
                  </Pill>
                )}
              </div>
            </div>
          </div>

          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="shrink-0 rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <Section title="Overview">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              {[
                [MapPin, "Location", `${job.location} · ${job.mode}`],
                [Briefcase, "Experience", job.experience],
                [Banknote, "Salary", job.salary],
                [
                  CalendarClock,
                  "Deadline",
                  d <= 0 ? "Closes today" : closesText(job),
                ],
              ].map(([Icon, label, value]) => (
                <div key={label}>
                  <dt className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <Icon size={12} />
                    {label}
                  </dt>

                  <dd className="mt-0.5 font-semibold text-slate-900">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          </Section>

          <Section title="About the job">
            <p className="text-sm leading-relaxed text-slate-600">
              {job.description}
            </p>
          </Section>

          <Section title="Your skill match">
            {!profileReady ? (
              <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                Add your skills and a target role to see how well you match.
                <button
                  type="button"
                  onClick={() => onNavigate?.("My Skills")}
                  className="ml-1 font-bold text-brand-700 hover:underline"
                >
                  Go to My Skills
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900">
                    {m.matched.length} of {req.length} skills
                  </p>

                  <p className="text-xs font-medium text-slate-500">{pct}%</p>
                </div>

                <div
                  className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"
                  role="progressbar"
                  aria-valuenow={pct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Skill match"
                >
                  <div
                    className="h-full rounded-full bg-brand-500 transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-600">
                  {aiWritten && (
                    <Sparkles
                      size={11}
                      className="mr-1 inline text-brand-500"
                    />
                  )}

                  {reason}

                  {aiWritten && (
                    <span className="ml-1 text-slate-500">(AI estimate)</span>
                  )}
                </p>

                {m.matched.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {m.matched.map((s) => (
                      <Pill
                        key={s}
                        className="bg-emerald-50 text-emerald-800 ring-emerald-200"
                        icon={
                          m.verifiedMatched.includes(s)
                            ? BadgeCheck
                            : CheckCircle2
                        }
                        title={
                          m.verifiedMatched.includes(s)
                            ? "Verified with proof"
                            : "In your skills"
                        }
                      >
                        {s}
                      </Pill>
                    ))}
                  </div>
                )}

                {m.missing.length > 0 && (
                  <ul className="mt-3">
                    {m.missing.map((s) => (
                      <li
                        key={s}
                        className="flex items-center justify-between gap-3 border-b border-slate-100 py-2.5 last:border-b-0"
                      >
                        <span className="text-sm font-semibold text-slate-900">
                          {s}
                        </span>

                        <button
                          type="button"
                          onClick={() =>
                            onNavigate?.("Career Roadmap", {
                              focusSkills: [s],
                            })
                          }
                          className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-brand-50 px-2.5 py-1.5 text-xs font-medium text-brand-700 transition-colors hover:bg-brand-100"
                        >
                          <Compass size={13} />
                          Roadmap
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </Section>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 p-4 sm:px-6">
          <button
            type="button"
            onClick={() => onReport(job)}
            className={ghostButtonClass}
          >
            <Flag size={14} />
            Report company
          </button>

          <button
            type="button"
            onClick={() => onApply(job)}
            disabled={applied || applying || d < 0}
            className={primaryButtonClass}
          >
            {applying ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                Applying...
              </>
            ) : applied ? (
              "Applied"
            ) : d < 0 ? (
              "Closed"
            ) : (
              "Apply now"
            )}
          </button>
        </div>
      </aside>
    </div>
  );
}
