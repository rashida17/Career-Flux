
import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  BriefcaseBusiness,
  MapPin,
  CalendarDays,
  Users,
  Trash2,
  XCircle,
  Eye,
  X,
  Clock,
  Check,
  GraduationCap,
} from "lucide-react";

// Company Logo Component
function CompanyLogo({
  logo,
  companyName,
  size = 20,
  className = "",
}) {
  const [imageError, setImageError] = useState(false);

  const imageUrl = logo
    ? logo.startsWith("http")
      ? logo
      : `http://localhost:5000${logo.startsWith("/") ? "" : "/"}${logo}`
    : "";

  return (
    <div className={className}>
      {imageUrl && !imageError ? (
        <img
          src={imageUrl}
          alt={companyName || "Company logo"}
          className="h-full w-full rounded-xl object-cover"
          onError={() => setImageError(true)}
        />
      ) : (
        <BriefcaseBusiness size={size} />
      )}
    </div>
  );
}

const statusStyles = {
  Active: "bg-brand-100 text-brand-800 border-brand-200",
  Closed: "bg-stone-100 text-slate-500 border-stone-200",
};

export default function MyPostedJobs({ onDelete, onClose }) {
  const [jobs, setJobs] = useState([]);
  const [filter, setFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedJob, setSelectedJob] = useState(null);

  // Fetch logged-in employer's jobs
  useEffect(() => {
    const fetchMyJobs = async () => {
      try {
        setLoading(true);
        setError("");

        const token =
          localStorage.getItem("careerFluxToken") ||
          sessionStorage.getItem("careerFluxToken");

        if (!token) {
          throw new Error("Please login to view your posted jobs.");
        }

        const response = await fetch(
          "http://localhost:5000/api/jobs/my-jobs",
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to fetch posted jobs.");
        }

        setJobs(data.jobs || []);
      } catch (err) {
        console.error("Fetch My Jobs Error:", err);
        setError(err.message || "Something went wrong.");
      } finally {
        setLoading(false);
      }
    };

    fetchMyJobs();
  }, []);

  // Popup Escape key and body scroll handling
  useEffect(() => {
    if (!selectedJob) return;

    const onKey = (e) => {
      if (e.key === "Escape") setSelectedJob(null);
    };

    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    window.addEventListener("keydown", onKey);

    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [selectedJob]);

  // Convert backend status into frontend status
  const getJobStatus = (status) => {
    if (status === "open") return "Active";
    if (status === "closed") return "Closed";

    return status?.charAt(0).toUpperCase() + status?.slice(1);
  };

  // Filter jobs
  const filteredJobs = jobs.filter((job) => {
    const status = getJobStatus(job.status);

    if (filter === "All") return true;

    return status === filter;
  });

  // Format date
  const formatDate = (date) => {
    if (!date) return "Not specified";

    return new Date(date).toLocaleDateString("en-PK", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const closePopup = () => setSelectedJob(null);

  const handleCloseJob = () => {
    if (!selectedJob) return;

    onClose?.(selectedJob._id);
    closePopup();
  };

  const handleDelete = () => {
    if (!selectedJob) return;

    onDelete?.(selectedJob._id);
    closePopup();
  };

  const selectedStatus = selectedJob
    ? getJobStatus(selectedJob.status)
    : "";

  const detailBox =
    "space-y-1 rounded-xl border border-stone-200 bg-cream p-3";

  const detailLabel = "font-bold text-slate-400";
  const detailValue = "font-bold text-slate-900";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
            My Posted Jobs
          </h1>

          <p className="mt-1 text-sm text-stone-500">
            Manage and track all your job opportunities.
          </p>
        </div>

        <span className="rounded-xl bg-brand-50 px-4 py-2 text-sm font-bold text-brand-700">
          {jobs.length} Total Jobs
        </span>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {["All", "Active", "Closed"].map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setFilter(item)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              filter === item
                ? "bg-brand-500 text-white"
                : "border border-stone-200 bg-white text-slate-600 hover:bg-brand-50"
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      {/* Loading */}
      {loading && (
        <div className="rounded-2xl border border-stone-200 bg-white px-6 py-16 text-center">
          <p className="text-sm font-medium text-stone-500">
            Loading your posted jobs...
          </p>
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          {error}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && filteredJobs.length === 0 && (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-16 text-center">
          <BriefcaseBusiness
            size={42}
            className="mx-auto text-stone-300"
          />

          <h3 className="mt-4 text-lg font-bold text-slate-800">
            No jobs found
          </h3>

          <p className="mt-2 text-sm text-stone-500">
            Your posted jobs will appear here.
          </p>
        </div>
      )}

      {/* Jobs Grid */}
      {!loading && !error && filteredJobs.length > 0 && (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,280px),280px))] justify-start gap-4">
          {filteredJobs.map((job) => {
            const status = getJobStatus(job.status);
            const skills = Array.isArray(job.skills) ? job.skills : [];

            return (
              <article
                key={job._id}
                className="group flex h-full min-h-[232px] w-[280px] max-w-full cursor-pointer flex-col justify-between space-y-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm outline-none transition hover:border-brand-500/40 focus-visible:border-brand-500 focus-visible:ring-2 focus-visible:ring-brand-100"
                onClick={() => setSelectedJob(job)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedJob(job);
                  }
                }}
                role="button"
                tabIndex={0}
                aria-label={`View details of ${job.title}`}
              >
                <div className="space-y-3">
                  {/* Job Header */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center space-x-3">
                      <CompanyLogo
                        logo={job.companyLogo}
                        companyName={job.companyName}
                        size={20}
                        className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-brand-200 bg-brand-50 text-brand-500"
                      />

                      <div className="min-w-0">
                        <h4 className="truncate text-sm font-bold text-slate-900 transition group-hover:text-brand-500">
                          {job.title}
                        </h4>

                        <p className="truncate text-[11px] text-slate-400">
                          {job.companyName || job.workMode || "Work mode not specified"}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-lg border px-2.5 py-1 text-[10px] font-bold ${
                        statusStyles[status] ||
                        "bg-stone-100 text-slate-500 border-stone-200"
                      }`}
                    >
                      {status}
                    </span>
                  </div>

                  {/* Main Job Overview */}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                    <span className="flex items-center gap-1">
                      <BriefcaseBusiness
                        size={12}
                        className="text-slate-400"
                      />
                      {job.jobType || "Not specified"}
                    </span>

                    <span className="flex items-center gap-1">
                      <GraduationCap
                        size={12}
                        className="text-brand-500"
                      />
                      {job.qualification || "Not specified"}
                    </span>
                  </div>

                  {/* Required Skills */}
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Skills
                    </p>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {skills.length > 0 ? (
                        skills.slice(0, 3).map((skill) => (
                          <span
                            key={skill}
                            className="inline-flex items-center gap-1 rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-0.5 text-[10px] font-bold text-brand-700"
                          >
                            {skill}
                          </span>
                        ))
                      ) : (
                        <span className="text-[11px] text-slate-400">
                          No skills specified
                        </span>
                      )}

                      {skills.length > 3 && (
                        <span className="text-[10px] font-bold text-slate-400">
                          +{skills.length - 3} more
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <span
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[10px] font-bold ${
                      statusStyles[status] ||
                      "bg-stone-100 text-slate-500 border-stone-200"
                    }`}
                  >
                    {status === "Active" ? (
                      <Clock size={12} />
                    ) : (
                      <XCircle size={12} />
                    )}
                    {status}
                  </span>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedJob(job);
                    }}
                    className="flex shrink-0 items-center space-x-1 rounded-xl bg-brand-500 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-brand-600"
                  >
                    <Eye size={12} />
                    <span>View More</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Job Details Popup */}
      {selectedJob &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
            onClick={closePopup}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="job-details-title"
              onClick={(e) => e.stopPropagation()}
              className="custom-popup-scrollbar w-full max-w-md space-y-4 overflow-y-auto rounded-2xl border border-stone-200 bg-white p-6 opacity-100 shadow-floating"
              style={{ maxHeight: "90vh" }}
            >
              {/* Popup Header */}
              <div className="flex items-start justify-between border-b border-stone-100 pb-3">
                <div className="flex items-center gap-3">
                  <CompanyLogo
                    logo={selectedJob.companyLogo}
                    companyName={selectedJob.companyName}
                    size={16}
                    className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand-50 text-brand-500"
                  />

                  <div>
                    <h3
                      id="job-details-title"
                      className="text-sm font-bold text-slate-900"
                    >
                      {selectedJob.companyName || "Job Details"}
                    </h3>

                    <p className="text-[11px] text-slate-400">
                      Complete information about your job listing
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closePopup}
                  aria-label="Close"
                  className="text-slate-400 transition hover:text-slate-600"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Job Summary */}
              <div className="space-y-3 text-xs">
                <div className={detailBox}>
                  <div className="flex justify-between gap-3">
                    <span className={detailLabel}>Job Title:</span>
                    <span className={`${detailValue} text-right`}>
                      {selectedJob.title || "Not specified"}
                    </span>
                  </div>

                  <div className="flex justify-between gap-3">
                    <span className={detailLabel}>Job Status:</span>
                    <span
                      className={`rounded-lg border px-2.5 py-0.5 text-[10px] font-bold ${
                        statusStyles[selectedStatus] ||
                        "bg-stone-100 text-slate-500 border-stone-200"
                      }`}
                    >
                      {selectedStatus}
                    </span>
                  </div>
                </div>

                {/* Job Information */}
                <div className="space-y-1">
                  <label className="mb-1 block font-bold text-slate-700">
                    Job Information
                  </label>

                  <div className={detailBox}>
                    <div className="flex justify-between gap-3">
                      <span className={detailLabel}>Job Type:</span>
                      <span className={detailValue}>
                        {selectedJob.jobType || "Not specified"}
                      </span>
                    </div>

                    <div className="flex justify-between gap-3">
                      <span className={detailLabel}>Work Mode:</span>
                      <span className={detailValue}>
                        {selectedJob.workMode || "Not specified"}
                      </span>
                    </div>

                    <div className="flex justify-between gap-3">
                      <span className={detailLabel}>Location:</span>
                      <span className={`${detailValue} text-right`}>
                        {selectedJob.location || "Not specified"}
                      </span>
                    </div>

                    <div className="flex justify-between gap-3">
                      <span className={detailLabel}>Deadline:</span>
                      <span className={detailValue}>
                        {formatDate(selectedJob.deadline)}
                      </span>
                    </div>

                    <div className="flex justify-between gap-3">
                      <span className={detailLabel}>Vacancies:</span>
                      <span className={detailValue}>
                        {selectedJob.vacancies || 0} Positions
                      </span>
                    </div>

                    {selectedJob.createdAt && (
                      <div className="flex justify-between gap-3">
                        <span className={detailLabel}>Posted On:</span>
                        <span className={detailValue}>
                          {formatDate(selectedJob.createdAt)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Required Skills */}
                <div>
                  <label className="mb-1 block font-bold text-slate-700">
                    Required Skills
                  </label>

                  <div className="flex flex-wrap gap-1.5 rounded-xl border border-stone-200 bg-cream p-3">
                    {Array.isArray(selectedJob.skills) &&
                    selectedJob.skills.length > 0 ? (
                      selectedJob.skills.map((skill) => (
                        <span
                          key={skill}
                          className="inline-flex items-center gap-1 rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-0.5 text-[10px] font-bold text-brand-700"
                        >
                          <Check size={10} />
                          {skill}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs font-medium text-slate-500">
                        No specific skills listed.
                      </span>
                    )}
                  </div>
                </div>

                {/* Full Description */}
                <div>
                  <label className="mb-1 block font-bold text-slate-700">
                    Job Description
                  </label>

                  <div className="rounded-xl border border-stone-200 bg-cream p-3">
                    <p className="whitespace-pre-line text-xs font-medium leading-5 text-slate-700">
                      {selectedJob.description ||
                        "No description provided."}
                    </p>
                  </div>
                </div>
              </div>

              {/* Popup Footer */}
              <div className="flex flex-wrap justify-end gap-2 border-t border-stone-100 pt-3">
                <button
                  type="button"
                  onClick={closePopup}
                  className="rounded-xl bg-stone-100 px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-stone-200"
                >
                  Cancel
                </button>

                {selectedStatus === "Active" && (
                  <button
                    type="button"
                    onClick={handleCloseJob}
                    className="flex items-center gap-2 rounded-xl border border-stone-200 px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-stone-50"
                  >
                    <XCircle size={13} />
                    Close Job
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleDelete}
                  className="flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2 text-xs font-bold text-white transition hover:bg-brand-600"
                >
                  <Trash2 size={13} />
                  Delete
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
