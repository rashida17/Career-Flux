
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  SearchX,
  Laptop,
  Zap,
  GraduationCap,
  Banknote,
} from "lucide-react";
import JobCard from "./JobCard";
import Dropdown from "./Dropdown";
import { JobDetailsPopup } from "../pages/MyPostedJobs";
import {
  categoryKeywords,
  TYPE_LABELS,
  HIGH_SALARY_MONTHLY_PKR,
} from "../data/jobs";
import { normalizeJob } from "../utils/jobUtils";
import { useAuth } from "../context/AuthContext";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

// Get the user's authentication token.
const getAuthToken = () => {
  return (
    localStorage.getItem("careerFluxToken") ||
    sessionStorage.getItem("careerFluxToken") ||
    localStorage.getItem("token") ||
    sessionStorage.getItem("token") ||
    ""
  );
};

// Get all possible identifiers for a job.
const getJobIdentifiers = (job) => {
  if (!job) return [];

  const identifiers = [
    job._id,
    job.id,
    job.jobId,
    job.job?._id,
    job.job?.id,
  ];

  return identifiers.filter(Boolean).map((id) => String(id));
};

// Get job identifiers from an application.
const getApplicationJobIdentifiers = (application) => {
  if (!application) return [];

  const job = application.job;

  const identifiers = [
    application.jobId,
    typeof job === "object" ? job?._id : job,
    typeof job === "object" ? job?.id : null,
    typeof job === "object" ? job?.jobId : null,
  ];

  return identifiers.filter(Boolean).map((id) => String(id));
};

// Convert database salary string into a number.
const getSalaryAmount = (salary) => {
  if (!salary || typeof salary !== "string") return 0;

  const amounts = salary.match(/\d[\d,]*/g);

  if (!amounts) return 0;

  const numbers = amounts
    .map((amount) => Number(amount.replace(/,/g, "")))
    .filter(Number.isFinite);

  return numbers.length ? Math.max(...numbers) : 0;
};

// Timestamp used for sorting.
const getCreatedTime = (job) => {
  const time = job?.createdAt
    ? new Date(job.createdAt).getTime()
    : NaN;

  return Number.isFinite(time) ? time : 0;
};

const QUICK_FILTERS = [
  { label: "All Jobs", icon: null, test: () => true },
  {
    label: "Remote",
    icon: Laptop,
    test: (job) => job.workMode === "Remote",
  },
  {
    label: "Urgent Hiring",
    icon: Zap,
    test: (job) => Boolean(job.urgent),
  },
  {
    label: "Internships",
    icon: GraduationCap,
    test: (job) => job.type === "internship",
  },
  {
    label: "High Salary",
    icon: Banknote,
    test: (job) =>
      getSalaryAmount(job.salary) >= HIGH_SALARY_MONTHLY_PKR,
  },
];

const SORT_OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "relevant", label: "Most Relevant" },
  { value: "paid", label: "Highest Paid" },
  { value: "paidLow", label: "Salary: Low to High" },
];

const chipBase =
  "inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 focus-visible:ring-offset-cream";

const activeChipClass = `${chipBase} bg-brand-500 text-white shadow-sm`;
const inactiveChipClass = `${chipBase} border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100`;

const scoreJob = (job, query) => {
  const q = query.toLowerCase();
  let score = 0;

  if (q && job.title?.toLowerCase().includes(q)) score += 100;
  else if (q && job.company?.toLowerCase().includes(q)) score += 50;

  return score;
};

const sorters = {
  newest: (a, b) => getCreatedTime(b) - getCreatedTime(a),
  relevant: (query) => (a, b) =>
    scoreJob(b, query) - scoreJob(a, query),
  paid: (a, b) =>
    getSalaryAmount(b.salary) - getSalaryAmount(a.salary),
  paidLow: (a, b) =>
    getSalaryAmount(a.salary) - getSalaryAmount(b.salary),
};

export default function FeaturedJobs({
  search = {},
  onClear = () => {},
  onApply = () => {},
  onBrowseAll = () => {},
}) {
  const { role, isAuthenticated } = useAuth();

  const normalizedRole = String(role || "").toLowerCase().trim();
  const isJobSeeker =
    isAuthenticated && normalizedRole === "jobseeker";

  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [sortBy, setSortBy] = useState("newest");
  const [activeFilter, setActiveFilter] = useState("All Jobs");
  const [selectedJob, setSelectedJob] = useState(null);
  const [savedJobs, setSavedJobs] = useState([]);

  // Applications already present in the backend.
  const [appliedJobIds, setAppliedJobIds] = useState(
    () => new Set()
  );

  // Applications submitted successfully during this session.
  const [justAppliedJobIds, setJustAppliedJobIds] = useState(
    () => new Set()
  );

  const [applyingJobIds, setApplyingJobIds] = useState(
    () => new Set()
  );

  const { query = "", location = "", category = "" } = search || {};

  // Fetch all open jobs from the database.
  useEffect(() => {
    const controller = new AbortController();

    const fetchJobs = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API}/api/jobs`, {
          signal: controller.signal,
        });

        const data = await response.json().catch(() => null);

        if (!response.ok) {
          throw new Error(data?.message || "Failed to load jobs.");
        }

        if (!data) {
          throw new Error("Unexpected response from the server.");
        }

        const formattedJobs = (data.jobs || []).map(normalizeJob);
        setJobs(formattedJobs);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Unable to load jobs.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchJobs();

    return () => controller.abort();
  }, []);

  // Fetch existing applications only for authenticated job seekers.
  useEffect(() => {
    const controller = new AbortController();

    const fetchMyApplications = async () => {
      if (!isJobSeeker) {
        setAppliedJobIds(new Set());
        setJustAppliedJobIds(new Set());
        return;
      }

      const token = getAuthToken();

      if (!token) {
        setAppliedJobIds(new Set());
        return;
      }

      try {
        const response = await fetch(`${API}/api/applications/my`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          signal: controller.signal,
        });

        const data = await response.json().catch(() => null);

        if (!response.ok) {
          if (response.status === 401 || response.status === 403) {
            setAppliedJobIds(new Set());
            return;
          }

          throw new Error(
            data?.message || "Unable to load your applications."
          );
        }

        const applications =
          data?.applications ||
          data?.data?.applications ||
          data?.data ||
          [];

        const ids = new Set();

        applications.forEach((application) => {
          getApplicationJobIdentifiers(application).forEach((id) => {
            ids.add(id);
          });
        });

        if (!controller.signal.aborted) {
          setAppliedJobIds(ids);
        }
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error("Failed to fetch applied jobs:", err);
        }
      }
    };

    fetchMyApplications();

    return () => controller.abort();
  }, [isJobSeeker]);

  const handleClear = () => {
    setActiveFilter("All Jobs");
    onClear();
  };

  const openJob = (job) => setSelectedJob(job);

  const closeJob = useCallback(() => {
    setSelectedJob(null);
  }, []);

  const handleToggleSave = (jobId) => {
    setSavedJobs((previous) =>
      previous.includes(jobId)
        ? previous.filter((id) => id !== jobId)
        : [...previous, jobId]
    );
  };

  // Already applied before this page session.
  const isJobApplied = (job) => {
    const identifiers = getJobIdentifiers(job);

    return identifiers.some((id) => appliedJobIds.has(id));
  };

  // Applied successfully during the current session.
  const isJobJustApplied = (job) => {
    const identifiers = getJobIdentifiers(job);

    return identifiers.some((id) => justAppliedJobIds.has(id));
  };

  const isJobApplying = (job) => {
    const identifiers = getJobIdentifiers(job);

    return identifiers.some((id) => applyingJobIds.has(id));
  };

  // Apply through the parent handler.
  const handleApply = async (job) => {
    const identifiers = getJobIdentifiers(job);
    const jobId = identifiers[0];

    if (
      !jobId ||
      isJobApplied(job) ||
      isJobJustApplied(job) ||
      isJobApplying(job)
    ) {
      return;
    }

    setApplyingJobIds((previous) => {
      const updated = new Set(previous);
      updated.add(jobId);
      return updated;
    });

    try {
      const result = await onApply(job);

      // Only an explicitly successful response changes button state.
      if (result?.success !== true) {
        return;
      }

      // A duplicate response means the application already existed.
      const targetState =
        result.applicationStatus === "already-applied"
          ? setAppliedJobIds
          : setJustAppliedJobIds;

      targetState((previous) => {
        const updated = new Set(previous);

        identifiers.forEach((id) => updated.add(id));

        return updated;
      });
    } catch (err) {
      console.error("Application failed:", err);
    } finally {
      setApplyingJobIds((previous) => {
        const updated = new Set(previous);
        updated.delete(jobId);
        return updated;
      });
    }
  };

  const visibleJobs = useMemo(() => {
    const chip =
      QUICK_FILTERS.find(
        (filter) => filter.label === activeFilter
      ) || QUICK_FILTERS[0];

    const filtered = jobs.filter((job) => {
      const typeLabel = TYPE_LABELS[job.type] || job.jobType || "";

      const text = [
        job.title,
        job.company,
        job.location,
        typeLabel,
        job.workMode,
        ...(job.skills || []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesQuery =
        !query || text.includes(query.toLowerCase());

      const keywords = categoryKeywords[category] || [];

      const matchesCategory =
        !category ||
        keywords.some((keyword) =>
          text.includes(keyword.toLowerCase())
        );

      const matchesLocation =
        !location ||
        (job.location || "")
          .toLowerCase()
          .includes(location.toLowerCase());

      return (
        matchesQuery &&
        matchesCategory &&
        matchesLocation &&
        chip.test(job)
      );
    });

    const sorter =
      sortBy === "relevant"
        ? sorters.relevant(query)
        : sorters[sortBy] || sorters.newest;

    return [...filtered].sort(sorter);
  }, [jobs, sortBy, activeFilter, query, location, category]);

  return (
    <section
      id="jobs"
      aria-labelledby="jobs-heading"
      className="scroll-mt-24 border-b border-stone-200 bg-cream py-14 sm:py-16"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Heading */}
        <div className="mb-6 flex gap-4">
          <span
            className="w-1 self-stretch rounded-full bg-brand-500"
            aria-hidden="true"
          />
          <div>
            <h2
              id="jobs-heading"
              className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl"
            >
              Latest jobs
            </h2>
            <p className="mt-1.5 max-w-xl text-sm leading-6 text-stone-500">
              Fresh roles where your skills can make a difference.
            </p>
          </div>
        </div>

        {/* Filters and sorting */}
        <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div
            className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 lg:flex-wrap lg:overflow-visible lg:pb-0"
            role="group"
            aria-label="Quick filters"
          >
            {QUICK_FILTERS.map(({ label, icon: Icon }) => (
              <button
                key={label}
                type="button"
                aria-pressed={activeFilter === label}
                onClick={() => setActiveFilter(label)}
                className={
                  activeFilter === label
                    ? activeChipClass
                    : inactiveChipClass
                }
              >
                {Icon && <Icon className="mr-1.5 h-4 w-4" />}
                {label}
              </button>
            ))}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="text-sm font-medium text-slate-500">
              Sort by:
            </span>
            <Dropdown
              id="sort-jobs"
              ariaLabel="Sort by"
              variant="compact"
              value={sortBy}
              onChange={setSortBy}
              options={SORT_OPTIONS}
            />
          </div>
        </div>

        {/* Results counter */}
        {!loading && !error && (
          <p
            aria-live="polite"
            className="mb-4 flex items-center gap-2 text-xs font-medium text-stone-500"
          >
            <span
              className="h-1.5 w-1.5 rounded-full bg-teal-500"
              aria-hidden="true"
            />
            Showing {visibleJobs.length} of {jobs.length} open jobs
          </p>
        )}

        {/* Loading */}
        {loading ? (
          <div className="rounded-2xl border border-stone-200 bg-white px-6 py-12 text-center">
            <p className="text-sm font-medium text-stone-500">
              Loading jobs...
            </p>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-white px-6 py-12 text-center">
            <h3 className="text-base font-bold text-slate-900">
              Unable to load jobs
            </h3>
            <p className="mt-1 text-sm text-stone-500">{error}</p>
          </div>
        ) : visibleJobs.length === 0 ? (
          <div className="rounded-2xl border border-stone-200 bg-white px-6 py-12 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
              <SearchX className="h-6 w-6" />
            </span>
            <h3 className="mt-4 text-base font-bold text-slate-900">
              No matching jobs found
            </h3>
            <p className="mt-1 text-sm text-stone-500">
              Try a different title, location, category or filter.
            </p>
            <button
              type="button"
              onClick={handleClear}
              className="mt-5 rounded-lg bg-brand-500 px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-600 focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <ul
            role="list"
            className="grid auto-rows-fr grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            {visibleJobs.map((job) => (
              <li key={job.id} className="flex w-full min-w-0">
                <JobCard
                  job={job}
                  onView={openJob}
                  isSaved={savedJobs.includes(job.id)}
                  onToggleSave={handleToggleSave}
                />
              </li>
            ))}
          </ul>
        )}

        {/* Browse all */}
        <div className="mt-8 text-center">
          <button
            type="button"
            onClick={onBrowseAll}
            className="group inline-flex items-center gap-2.5 rounded-full border border-brand-200 bg-brand-50/90 px-6 py-2.5 text-sm font-semibold text-brand-700 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-600 hover:bg-brand-600 hover:text-white hover:shadow-md hover:shadow-brand-600/20 active:translate-y-0 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
          >
            <span>Browse all jobs</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
          </button>
        </div>
      </div>

      {/* Job Details popup */}
      {selectedJob && (
        <JobDetailsPopup
          job={selectedJob}
          mode="home"
          onApply={handleApply}
          isApplied={
            isJobApplied(selectedJob) ||
            isJobJustApplied(selectedJob)
          }
          applicationLabel={
            isJobJustApplied(selectedJob)
              ? "Applied"
              : isJobApplied(selectedJob)
                ? "Already Applied"
                : "Apply Now"
          }
          isApplying={isJobApplying(selectedJob)}
          onClose={closeJob}
        />
      )}
    </section>
  );
}
