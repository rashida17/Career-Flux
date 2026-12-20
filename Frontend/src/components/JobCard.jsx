import {
  ArrowRight,
  Banknote,
  Briefcase,
  Clock,
  MapPin,
} from "lucide-react";
import { CompanyLogo } from "./CompanyProfileHero";
import {
  formatPosted,
  formatSalary,
  getStatusBadge,
  TYPE_LABELS,
} from "../data/jobs";
import { NOT_SPECIFIED_LABEL } from "../utils/jobUtils";
import { useLocation, useNavigate } from "react-router-dom";

const badgeStyles = {
  red: "border-brand-200 bg-brand-50 text-brand-700",
  amber: "border-brand-200 bg-brand-100 text-brand-800",
  blue: "border-brand-200 bg-brand-50 text-brand-700",
  slate: "border-stone-200 bg-stone-50 text-slate-600",
  green: "border-brand-200 bg-brand-100 text-brand-800",
};

export default function JobCard({
  job,
  company,
  onView,
  variant = "seeker",
  status,
}) {
  const navigate = useNavigate();
  const location = useLocation();

  const companyInfo = company ?? {
    name: job.company,
    logoUrl: job.logoUrl,
  };

  const companyId =
    companyInfo.id ||
    companyInfo._id ||
    companyInfo.companyId ||
    job.companyId ||
    job.company_id ||
    job.companyProfileId;

  // Open company profile without triggering job details
const openCompanyProfile = (event) => {
  event.stopPropagation();

  if (companyId) {
    const profilePath =
      variant === "employer"
        ? `/employerdashboard/company/${encodeURIComponent(companyId)}`
        : `/company/${encodeURIComponent(companyId)}`;

    const sourceLabel =
      location.pathname.includes("my-posted-jobs")
        ? "My Posted Jobs"
        : location.pathname.includes("post-job")
          ? "Posted Jobs"
          : location.pathname.includes("browse")
            ? "Browse Jobs"
            : "Previous Page";

    navigate(profilePath, {
      state: {
        from: {
          pathname: location.pathname,
          label: sourceLabel,
        },
      },
    });
  }
};

  // Open job details popup
  const openJobDetails = () => {
    onView?.(job);
  };

  const badges = job.badges ?? [
    ...(getStatusBadge(job)
      ? [
          {
            label: getStatusBadge(job),
            tone: job.urgent ? "amber" : "blue",
          },
        ]
      : []),
    ...(TYPE_LABELS[job.type]
      ? [{ label: TYPE_LABELS[job.type], tone: "slate" }]
      : []),
    ...(job.workMode ? [{ label: job.workMode, tone: "blue" }] : []),
  ];

  const salaryLabel =
    job.salary && typeof job.salary === "object"
      ? formatSalary(job.salary) || NOT_SPECIFIED_LABEL
      : job.salary || NOT_SPECIFIED_LABEL;

  const postedLabel =
    job.posted ??
    (job.postedDaysAgo != null
      ? formatPosted(job.postedDaysAgo)
      : "Recently");

  return (
    <div
      onClick={openJobDetails}
      className="group flex h-full min-h-[244px] w-full min-w-0 cursor-pointer flex-col justify-between gap-5 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm transition hover:border-brand-500/40 focus-visible:border-brand-500 focus-visible:ring-2 focus-visible:ring-brand-100"
    >
      <div className="space-y-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={openCompanyProfile}
            disabled={!companyId}
            aria-label={`View ${companyInfo.name} company profile`}
            className="shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 disabled:cursor-default"
          >
            <CompanyLogo
              logoUrl={companyInfo.logoUrl}
              name={companyInfo.name}
              className="h-11 w-11 shrink-0 rounded-xl border border-brand-100"
            />
          </button>

          <div className="min-w-0 space-y-0.5">
            <h4 className="truncate text-sm font-bold text-slate-900 transition group-hover:text-brand-500">
              {job.title}
            </h4>

            <button
              type="button"
              onClick={openCompanyProfile}
              disabled={!companyId}
              className="block max-w-full truncate text-left text-xs text-slate-400 transition hover:text-brand-600 hover:underline disabled:cursor-default disabled:no-underline"
            >
              {companyInfo.name}
            </button>
            {job.jobId && (
  <p className="text-[10px] font-semibold text-slate-400">
    Job ID: {job.jobId}
  </p>
)}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {badges.map((badge) => (
            <span
              key={badge.label}
              className={`inline-flex items-center rounded-lg border px-2.5 py-0.5 text-[10px] font-bold ${
                badgeStyles[badge.tone] ?? badgeStyles.slate
              }`}
            >
              {badge.label}
            </span>
          ))}
        </div>

        <div className="space-y-2.5 pt-0.5 text-xs">
          <div className="flex items-center gap-1.5 font-black text-slate-900">
            <Banknote size={15} className="shrink-0 text-brand-500" />
            <span>{salaryLabel}</span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-500">
            <span className="flex items-center gap-1.5">
              <Briefcase size={12} className="shrink-0 text-slate-400" />
              {job.level ?? job.experience}
            </span>

            <span className="flex items-center gap-1.5">
              <Clock size={12} className="shrink-0 text-slate-400" />
              {postedLabel}
            </span>
          </div>
        </div>
      </div>

      {/* Footer */}
      {variant === "employer" ? (
        <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
          <span
            className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-[10px] font-bold ${
              status === "Active"
                ? "border-brand-200 bg-brand-100 text-brand-800"
                : "border-stone-200 bg-stone-100 text-slate-500"
            }`}
          >
            {status || "Closed"}
          </span>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onView?.(job);
            }}
            className="inline-flex items-center gap-1 rounded-xl bg-brand-500 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-brand-600"
          >
            <span>View More</span>
            <ArrowRight size={12} />
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
          <span className="flex min-w-0 items-center gap-1.5 truncate text-[11px] font-semibold text-slate-500">
            <MapPin size={12} className="shrink-0 text-brand-500" />
            <span className="truncate">{job.location}</span>
          </span>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onView?.(job);
            }}
            className="inline-flex items-center gap-1 rounded-xl bg-brand-500 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-brand-600"
          >
            <span>View</span>
            <ArrowRight size={12} />
          </button>
        </div>
      )}
    </div>
  );
}
