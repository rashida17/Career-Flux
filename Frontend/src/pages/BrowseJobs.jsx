
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useOutletContext, useSearchParams } from "react-router-dom";
import {
  X,
  Sparkles,
  Flag,
  SearchX,
  AlertTriangle,
  Loader2,
  Info,
  CheckCircle2,
} from "lucide-react";

import FormLayout from "../components/FormLayout";
import JobCard from "../components/JobCard";
import BrowseJobsControls from "../components/jobseeker/jobs/BrowseJobsControls";
import { JobDetailsPopup } from "./MyPostedJobs";

import {
  fetchJobs,
  fetchMyApplications,
  getAuthToken,
  submitApplication,
} from "../api/jobs";

import { useAuth } from "../context/AuthContext";

import {
  scoreJob,
  hasProfileData,
  daysLeft,
} from "../features/jobs/jobMatching";

import { normalizeJob } from "../utils/jobUtils";

const DEFAULT_PROFILE = {
  name: "",
  skills: [],
  targetRole: "",
  location: "",
};

const PAGE_SIZE = 9;
const AI_TOP = 10;

const REPORT_REASONS = [
  "Fake or scam job",
  "Asked for payment",
  "Misleading information",
  "Inappropriate behavior",
  "Other",
];

const primaryBtn =
  "inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

const ghostBtn =
  "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-brand-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500";

/* ================= JOB ID HELPERS ================= */

const getJobIdentifiers = (job) => {
  if (!job) return [];

  const identifiers = [
    job.id,
    job._id,
    job.jobId,
    job.job_id,
  ];

  return [
    ...new Set(
      identifiers
        .filter(Boolean)
        .map((id) => String(id).trim())
    ),
  ];
};

/* ================= REPORT MODAL ================= */

function Modal({ open, onClose, children }) {
  useEffect(() => {
    if (!open) return;

    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/40 p-4"
      onMouseDown={(e) =>
        e.target === e.currentTarget && onClose()
      }
      role="dialog"
      aria-modal="true"
    >
      <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white shadow-floating">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 z-10 rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
        >
          <X size={18} />
        </button>

        {children}
      </div>
    </div>
  );
}

/* ================= MAIN BROWSE JOBS PAGE ================= */

export default function BrowseJobs({
  profile = DEFAULT_PROFILE,
  initialJobs = [],
  initialApplied = [],
  simulateAiFailure = false,
  embedded = false,
  onNavigate: propOnNavigate,
  onReport,
}) {
  const outlet = useOutletContext() || {};
  const onNavigate = propOnNavigate || outlet.onNavigate;

  const [searchParams, setSearchParams] = useSearchParams();

  const { isAuthenticated, role, requestAccess } = useAuth();

  const [jobs, setJobs] = useState(null);
  const [loadState, setLoadState] = useState("loading");

  const [mode, setMode] = useState("all");

  const query = searchParams.get("search") || "";

  const setQuery = (value) => {
    const nextParams = new URLSearchParams(searchParams);

    if (value) {
      nextParams.set("search", value);
    } else {
      nextParams.delete("search");
    }

    setSearchParams(nextParams, { replace: true });
  };

  const [filters, setFilters] = useState({
    location: "",
    experience: "",
    industry: "",
  });

  const [sort, setSort] = useState("newest");

  const filtersKey = JSON.stringify([
    query,
    filters,
    sort,
    mode,
  ]);

  const [showFilters, setShowFilters] = useState(false);
  const [visible, setVisible] = useState(PAGE_SIZE);

  const [previousFiltersKey, setPreviousFiltersKey] =
    useState(filtersKey);

  if (previousFiltersKey !== filtersKey) {
    setPreviousFiltersKey(filtersKey);
    setVisible(PAGE_SIZE);
  }

  const [applied, setApplied] = useState(
    () =>
      new Set(
        Array.isArray(initialApplied)
          ? initialApplied.map(String)
          : []
      )
  );

  const [applicationsLoading, setApplicationsLoading] =
    useState(false);

  const [applyingId, setApplyingId] = useState(null);

  const openId = searchParams.get("job");

  const setOpenId = (id) => {
    const nextParams = new URLSearchParams(searchParams);

    if (id) {
      nextParams.set("job", String(id));
    } else {
      nextParams.delete("job");
    }

    setSearchParams(nextParams, { replace: true });
  };

  const [reportFor, setReportFor] = useState(null);

  const [aiState, setAiState] = useState({
    status: "idle",
    reasons: {},
  });

  const [toast, setToast] = useState("");

  const toastTimer = useRef(null);
  const aiCache = useRef({});

  useEffect(() => {
    return () => clearTimeout(toastTimer.current);
  }, []);

  const notify = (msg) => {
    setToast(msg);

    clearTimeout(toastTimer.current);

    toastTimer.current = setTimeout(() => {
      setToast("");
    }, 3000);
  };

  const navigateFeature = (target, state) => {
    if (onNavigate) {
      onNavigate(target, state);
      return;
    }

    const destinations = {
      "My Skills": "/jobseekerdashboard/skills",
      "My Profile": "/jobseekerdashboard/profile",
      "Career Roadmap": "/jobseekerdashboard/roadmap",
    };

    requestAccess(
      destinations[target] || "/jobseekerdashboard",
      "jobseeker",
      state
    );
  };

  /* ================= LOAD JOBS ================= */

  const load = async () => {
    setLoadState("loading");

    try {
      const token = getAuthToken();

      const { res, data } = await fetchJobs(token);

      if (!res.ok) {
        throw new Error(data.message || "Failed to load jobs");
      }

      const rawJobs = Array.isArray(data)
        ? data
        : Array.isArray(data.jobs)
          ? data.jobs
          : [];

      setJobs(rawJobs.map(normalizeJob));
      setLoadState("ready");
    } catch (err) {
      console.error("Error loading jobs from DB:", err);
      setLoadState("error");
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => load(), 0);

    return () => clearTimeout(timer);

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ================= LOAD MY APPLICATIONS ================= */

  useEffect(() => {
    let cancelled = false;

    const loadMyApplications = async () => {
      if (!isAuthenticated || role !== "jobseeker") {
        setApplied(new Set());
        setApplicationsLoading(false);
        return;
      }

      const token = getAuthToken();

      if (!token) {
        setApplied(new Set());
        setApplicationsLoading(false);
        return;
      }

      setApplicationsLoading(true);

      try {
        const { res, data } = await fetchMyApplications(token);

        if (!res.ok) {
          throw new Error(
            data.message || "Unable to load your applications."
          );
        }

        const applications = Array.isArray(data)
          ? data
          : Array.isArray(data.applications)
            ? data.applications
            : [];

        const appliedJobIds = new Set();

        applications.forEach((application) => {
          const job = application.job;

          const identifiers = [
            application.jobId,
            application.job_id,
            job?._id,
            job?.id,
            job?.jobId,
            job?.job_id,
            typeof job === "string" ? job : null,
          ];

          identifiers.forEach((id) => {
            if (id) {
              appliedJobIds.add(String(id).trim());
            }
          });
        });

        if (!cancelled) {
          setApplied(appliedJobIds);
        }
      } catch (error) {
        console.error("Load My Applications Error:", error);

        if (!cancelled) {
          notify(
            error.message || "Unable to load your applications."
          );
        }
      } finally {
        if (!cancelled) {
          setApplicationsLoading(false);
        }
      }
    };

    loadMyApplications();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, role]);

  /* ================= CHECK APPLIED JOB ================= */

  const isJobApplied = (job) => {
    const identifiers = getJobIdentifiers(job);

    return identifiers.some((id) => applied.has(id));
  };

  const markJobAsApplied = (job) => {
    const identifiers = getJobIdentifiers(job);

    setApplied((previous) => {
      const updated = new Set(previous);

      identifiers.forEach((id) => updated.add(id));

      return updated;
    });
  };

  /* ================= PROFILE MATCHING ================= */

  const profileReady = hasProfileData(profile);
  const hasRole = Boolean(profile.targetRole?.trim());

  const scored = useMemo(
    () =>
      (jobs || [])
        .filter((j) => j.is_active && daysLeft(j) >= 0)
        .map((job) => ({
          job,
          m: scoreJob(job, profile),
        })),
    [jobs, profile]
  );

  const profileKey = JSON.stringify(profile);

  /* ================= AI RECOMMENDATIONS ================= */

  const runAi = () => {
    if (!profileReady || scored.length === 0) return;

    const top = [...scored]
      .sort((a, b) => b.m.score - a.m.score)
      .slice(0, AI_TOP);

    setAiState((s) => ({
      ...s,
      status: "loading",
    }));

    const reasons = Object.fromEntries(
      top.map(({ job, m }) => [
        job.id,
        m.reason ||
          (m.missing.length
            ? `Main skills to develop: ${m.missing
                .slice(0, 3)
                .join(", ")}`
            : "This role matches your current profile."),
      ])
    );

    aiCache.current[profileKey] = reasons;

    setAiState({
      status: "done",
      reasons,
    });
  };

  useEffect(() => {
    if (mode !== "ai" || scored.length === 0) return;

    const cached = aiCache.current[profileKey];

    if (cached) {
      setAiState({
        status: "done",
        reasons: cached,
      });
    } else {
      runAi();
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, profileKey, scored.length]);

  /* ================= FILTER OPTIONS ================= */

  const options = useMemo(
    () => ({
      locations: [
        ...new Set(scored.map(({ job }) => job.location)),
      ].sort(),

      industries: [
        ...new Set(scored.map(({ job }) => job.industry)),
      ].sort(),
    }),
    [scored]
  );

  /* ================= FILTER AND SORT JOBS ================= */

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();

    const expOk = (j) =>
      !filters.experience ||
      (filters.experience === "entry" && j.experienceMin <= 1) ||
      (filters.experience === "mid" &&
        j.experienceMin >= 1 &&
        j.experienceMin <= 3) ||
      (filters.experience === "senior" &&
        j.experienceMin >= 3);

    const out = scored.filter(
      ({ job: j }) =>
        (!q ||
          j.title.toLowerCase().includes(q) ||
          String(j.company || "").toLowerCase().includes(q) ||
          String(j.companyName || "").toLowerCase().includes(q) ||
          (j.requiredSkills || []).some((s) =>
            s.toLowerCase().includes(q)
          )) &&
        (!filters.location || j.location === filters.location) &&
        (!filters.industry || j.industry === filters.industry) &&
        expOk(j)
    );

    const by = {
      match: (a, b) => b.m.score - a.m.score,

      newest: (a, b) =>
        a.job.postedDaysAgo - b.job.postedDaysAgo,

      closing: (a, b) =>
        daysLeft(a.job) - daysLeft(b.job),
    }[sort];

    out.sort((a, b) => {
      if (mode === "ai") {
        const aa = isJobApplied(a.job);
        const bb = isJobApplied(b.job);

        if (aa !== bb) return aa ? 1 : -1;
      }

      return by(a, b);
    });

    return out;
  }, [scored, query, filters, sort, mode, applied]);

  /* ================= ACTIVE FILTER CHIPS ================= */

  const activeChips = [
    filters.location && {
      key: "location",
      label: filters.location,
    },

    filters.experience && {
      key: "experience",
      label: {
        entry: "Entry level",
        mid: "Mid level",
        senior: "Senior",
      }[filters.experience],
    },

    filters.industry && {
      key: "industry",
      label: filters.industry,
    },
  ].filter(Boolean);

  const clearAll = () => {
    setQuery("");

    setFilters({
      location: "",
      experience: "",
      industry: "",
    });
  };

  const switchMode = (next) => {
    setMode(next);
    setSort(next === "ai" ? "match" : "newest");
  };

  /* ================= APPLY JOB ================= */

  const apply = async (job) => {
    const jobId = String(job.id);

    if (
      isJobApplied(job) ||
      applyingId ||
      applicationsLoading
    ) {
      return;
    }

    if (!isAuthenticated || role !== "jobseeker") {
      requestAccess(
        `/jobs?job=${encodeURIComponent(jobId)}`,
        "jobseeker"
      );

      return;
    }

    const token = getAuthToken();

    if (!token) {
      requestAccess(
        `/jobs?job=${encodeURIComponent(jobId)}`,
        "jobseeker"
      );

      return;
    }

    try {
      setApplyingId(jobId);

      const { res, data } = await submitApplication(jobId, token);

      if (res.status === 409) {
        markJobAsApplied(job);
        return;
      }

      if (!res.ok) {
        throw new Error(
          data.message || "Unable to submit application."
        );
      }

      markJobAsApplied(job);

      notify(
        `Applied to ${job.title} at ${job.company}. Track it in My Applications.`
      );
    } catch (error) {
      console.error("Apply Job Error:", error);

      notify(
        error.message || "Something went wrong while applying."
      );
    } finally {
      setApplyingId(null);
    }
  };

  /* ================= REPORT JOB ================= */

  const submitReport = (values) => {
    onReport?.({
      employer_id: reportFor.employer_id,
      job_id: reportFor.id,
      reason: values.reason,
      description: values.description.trim(),
    });

    notify("Report submission is not connected yet.");

    setReportFor(null);
  };

  const reportFields = [
    {
      name: "reason",
      label: "Reason",
      type: "select",
      icon: Flag,
      placeholder: "Select a reason",
      options: REPORT_REASONS,
      full: true,
    },

    {
      name: "description",
      label: "What happened?",
      type: "textarea",
      rows: 4,
      maxLength: 500,
      minLength: 10,
      placeholder: "Describe the problem so our team can review it.",
    },
  ];

  /* ================= SELECTED JOB ================= */

  const open =
    list.find(
      ({ job }) => String(job.id) === String(openId)
    ) ||
    scored.find(
      ({ job }) => String(job.id) === String(openId)
    ) ||
    null;

  const aiMode = mode === "ai";

  const allWeak =
    aiMode &&
    list.length > 0 &&
    list.every(({ m }) => m.label === "Weak");

  /* ================= JOB CARD BADGES ================= */

  const getCardBadges = (job, m) => {
    const badges = [];

    if (job.verified) {
      badges.push({
        label: "Verified",
        tone: "green",
      });
    }

    if (isJobApplied(job)) {
      badges.push({
        label: "Applied",
        tone: "green",
      });
    } else if (aiMode && profileReady) {
      badges.push({
        label: `${m.label} Match`,
        tone:
          m.label === "Strong"
            ? "green"
            : m.label === "Medium"
              ? "amber"
              : "slate",
      });
    }

    if (job.mode) {
      badges.push({
        label: job.mode,
        tone: "blue",
      });
    }

    return badges;
  };

  const CardGrid = embedded ? "div" : "ul";

  const cardGridClass = embedded
    ? "grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3"
    : "grid auto-rows-fr grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4";

  return (
    <>
      {/* ================= BROWSE JOBS TOAST ================= */}

      {toast &&
        createPortal(
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 right-5 z-[999999] flex items-center gap-2 rounded-xl bg-brand-800 px-4 py-3 text-xs text-white shadow-floating"
          >
            <CheckCircle2
              size={15}
              className="text-brand-200"
            />
            <span>{toast}</span>
          </div>,
          document.body
        )}

      <div
        className={`mx-auto max-w-7xl space-y-6 pb-12 font-sans ${
          embedded
            ? ""
            : "w-full px-4 sm:px-6 lg:px-8"
        }`}
      >
        {/* ================= HERO ================= */}

        <section className="mb-2 space-y-6 pt-4 pb-2">
          <div>
            <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
              Browse Jobs
            </h1>

            <p className="mt-1 text-sm text-stone-500">
              Search open positions, or let AI recommend jobs that fit your profile.
            </p>
          </div>

          <BrowseJobsControls
            query={query}
            onQueryChange={setQuery}
            mode={mode}
            onModeChange={switchMode}
            sort={sort}
            onSortChange={setSort}
            aiMode={aiMode}
            showFilters={showFilters}
            onToggleFilters={() =>
              setShowFilters((value) => !value)
            }
            activeChips={activeChips}
            options={options}
            filters={filters}
            onFilterChange={(key, value) =>
              setFilters((current) => ({
                ...current,
                [key]: value,
              }))
            }
            onClearFilter={(key) =>
              setFilters((current) => ({
                ...current,
                [key]: "",
              }))
            }
            onClearAll={clearAll}
          />
        </section>

        {/* ================= AI NOTICES ================= */}

        {aiMode && !profileReady && (
          <section className="rounded-2xl border border-stone-200 bg-stone-50/50 p-8 text-center shadow-soft sm:p-10">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-700">
              <Sparkles size={22} />
            </span>

            <h3 className="mt-3 text-base font-extrabold text-slate-900">
              Complete your profile to get recommendations
            </h3>

            <p className="mx-auto mt-1 max-w-md text-sm text-stone-500">
              AI matches use your skills and target role. Add them and your best-fit jobs appear here.
            </p>

            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => navigateFeature("My Skills")}
                className={primaryBtn}
              >
                Add skills
              </button>

              <button
                type="button"
                onClick={() => navigateFeature("My Profile")}
                className={`${ghostBtn} h-10 text-sm`}
              >
                Set target role
              </button>
            </div>
          </section>
        )}

        {aiMode && profileReady && !hasRole && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <span className="inline-flex items-center gap-2 font-medium">
              <Info size={16} />
              Matching on skills only. Add a target role to improve matches.
            </span>

            <button
              type="button"
              onClick={() => navigateFeature("My Profile")}
              className="text-xs font-bold underline"
            >
              Add target role
            </button>
          </div>
        )}

        {aiMode && profileReady && aiState.status === "failed" && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-stone-200 bg-stone-100 px-4 py-3 text-sm text-slate-700"
          >
            <span className="inline-flex items-center gap-2 font-medium">
              <Info size={16} />
              Showing basic matches. AI explanations are unavailable right now.
            </span>

            <button
              type="button"
              onClick={runAi}
              className="text-xs font-bold text-brand-700 underline"
            >
              Try again
            </button>
          </div>
        )}

        {allWeak && (
          <div className="rounded-2xl border border-stone-200 bg-stone-100 px-4 py-3 text-sm text-slate-700">
            No strong matches right now. Try{" "}
            <button
              type="button"
              onClick={() => switchMode("all")}
              className="font-bold text-brand-700 underline"
            >
              All jobs
            </button>
            , or{" "}
            <button
              type="button"
              onClick={() => navigateFeature("Career Roadmap")}
              className="font-bold text-brand-700 underline"
            >
              learn a new skill
            </button>{" "}
            to widen your options.
          </div>
        )}

        {/* ================= JOB CARDS SECTION ================= */}

        <section>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Available Positions
              </h2>

              <p className="mt-1 text-xs text-stone-500">
                {list.length} {list.length === 1 ? "job" : "jobs"} found
              </p>
            </div>

            {aiMode && aiState.status === "loading" && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500">
                <Loader2 size={14} className="animate-spin" />
                Writing AI explanations...
              </span>
            )}
          </div>

          {/* Loading */}
          {loadState === "loading" && (
            <div
              className="flex min-h-[250px] flex-col items-center justify-center gap-3 rounded-2xl border border-stone-200 bg-white"
              aria-busy="true"
            >
              <Loader2
                size={28}
                className="animate-spin text-brand-500"
              />

              <p className="text-sm font-medium text-stone-500">
                Loading jobs...
              </p>
            </div>
          )}

          {/* Error */}
          {loadState === "error" && (
            <div
              role="alert"
              className="flex min-h-[250px] flex-col items-center justify-center gap-3 rounded-2xl border border-stone-200 bg-white"
            >
              <AlertTriangle
                size={28}
                className="text-rose-600"
              />

              <p className="text-sm font-bold text-slate-900">
                We could not load jobs
              </p>

              <button
                type="button"
                onClick={load}
                className={primaryBtn}
              >
                Try again
              </button>
            </div>
          )}

          {/* Empty State */}
          {loadState === "ready" && list.length === 0 && (
            <div className="flex min-h-[300px] flex-col items-center justify-center gap-3 rounded-2xl border border-stone-200 bg-white px-6 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-stone-100">
                <SearchX
                  size={25}
                  className="text-stone-400"
                />
              </div>

              <h3 className="text-base font-extrabold text-slate-900">
                No jobs found
              </h3>

              <p className="max-w-sm text-sm text-stone-500">
                We couldn&apos;t find any jobs matching your search. Try different keywords or remove some filters.
              </p>

              <button
                type="button"
                onClick={clearAll}
                className="mt-2 text-sm font-bold text-brand-700 hover:underline"
              >
                Clear filters
              </button>
            </div>
          )}

          {/* JOB CARDS GRID */}
          {loadState === "ready" && list.length > 0 && (
            <CardGrid
              role={embedded ? undefined : "list"}
              className={cardGridClass}
            >
              {list.slice(0, visible).map(({ job, m }) => {
                const cardJob = {
                  ...job,
                  company: job.company,
                  level: job.level,
                  workMode: job.workMode,
                  logoUrl: job.logoUrl,
                  salary: job.salary,
                  badges: embedded
                    ? getCardBadges(job, m)
                    : undefined,
                };

                const card = (
                  <JobCard
                    key={job.id}
                    job={cardJob}
                    company={
                      embedded
                        ? {
                            name: job.company,
                            logoUrl: job.logoUrl,
                            id: job.companyId,
                          }
                        : undefined
                    }
                    isSaved={false}
                    onView={() => setOpenId(job.id)}
                  />
                );

                return embedded ? (
                  card
                ) : (
                  <li
                    key={job.id}
                    className="flex w-full min-w-0"
                  >
                    {card}
                  </li>
                );
              })}
            </CardGrid>
          )}

          {/* Load More */}
          {loadState === "ready" && visible < list.length && (
            <div className="mt-8 flex justify-center">
              <button
                type="button"
                onClick={() =>
                  setVisible((previous) => previous + PAGE_SIZE)
                }
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-stone-200 bg-white px-5 text-sm font-semibold text-stone-700 shadow-2xs transition hover:bg-stone-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
              >
                Load more

                <span className="text-stone-400">
                  ({list.length - visible} left)
                </span>
              </button>
            </div>
          )}
        </section>
      </div>

      {/* ================= REUSED CENTERED JOB DETAILS POPUP ================= */}

      {open && (
        <JobDetailsPopup
          job={open.job}
          mode="home"
          isApplied={isJobApplied(open.job)}
          isApplying={applyingId === String(open.job.id)}
          onClose={() => setOpenId(null)}
          onApply={apply}
        />
      )}

      {/* ================= REPORT MODAL ================= */}

      <Modal
        open={Boolean(reportFor)}
        onClose={() => setReportFor(null)}
      >
        {reportFor && (
          <FormLayout
            title="Report company"
            description={`Tell us about a problem with ${reportFor.company}. Our team will review it.`}
            submitLabel="Send report"
            submitPlacement="bottom"
            fields={reportFields}
            onSubmit={submitReport}
          />
        )}
      </Modal>
    </>
  );
}
