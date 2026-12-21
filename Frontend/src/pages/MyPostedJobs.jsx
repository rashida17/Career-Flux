
import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import JobCard from "../components/JobCard";

import {
  BriefcaseBusiness,
  Check,
  XCircle,
  X,
  Pencil,
  LoaderCircle,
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

const getJobStatus = (status) => {
  if (status === "open") return "Active";
  if (status === "closed") return "Closed";

  return status?.charAt(0).toUpperCase() + status?.slice(1);
};

const formatDate = (date) => {
  if (!date) return "Not specified";

  return new Date(date).toLocaleDateString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

// Reusable popup used by Employer, Home and Browse Jobs pages
export function JobDetailsPopup({
  job,
  mode = "employer",
  onClose,
  onEdit,
  onCloseJob,
  onApply,
  isClosing = false,
  isApplying = false,
  isApplied = false,
  actionError = "",
}) {
  if (!job) return null;

  const selectedStatus = getJobStatus(job.status);

  const detailBox =
    "space-y-1 rounded-xl border border-stone-200 bg-cream p-3";

  const detailLabel = "font-bold text-slate-400";
  const detailValue = "font-bold text-slate-900";

  const isEmployer = mode === "employer";

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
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
              logo={job.companyLogo || job.logoUrl}
              companyName={job.companyName || job.company}
              size={16}
              className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand-50 text-brand-500"
            />

            <div>
              <h3
                id="job-details-title"
                className="text-sm font-bold text-slate-900"
              >
                {job.companyName || job.company || "Job Details"}
              </h3>

              <p className="text-[11px] text-slate-400">
                Complete information about this job listing
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="text-slate-400 transition hover:text-slate-600"
          >
            <X size={18} />
          </button>
        </div>

        {/* Job Summary */}
        <div className="space-y-3 text-xs">
          <div className={detailBox}>
            {/* Job ID */}
            <div className="flex justify-between gap-3">
              <span className={detailLabel}>Job ID:</span>
              <span className={`${detailValue} text-right`}>
                {job.jobId || "Not assigned"}
              </span>
            </div>

            {/* Job Title */}
            <div className="flex justify-between gap-3">
              <span className={detailLabel}>Job Title:</span>
              <span className={`${detailValue} text-right`}>
                {job.title || "Not specified"}
              </span>
            </div>

            {/* Job Status */}
            <div className="flex justify-between gap-3">
              <span className={detailLabel}>Job Status:</span>
              <span
                className={`rounded-lg border px-2.5 py-0.5 text-[10px] font-bold ${
                  statusStyles[selectedStatus] ||
                  "bg-stone-100 text-slate-500 border-stone-200"
                }`}
              >
                {selectedStatus || "Not specified"}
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
                  {job.jobType || "Not specified"}
                </span>
              </div>

              <div className="flex justify-between gap-3">
                <span className={detailLabel}>Work Mode:</span>
                <span className={detailValue}>
                  {job.workMode || "Not specified"}
                </span>
              </div>

              <div className="flex justify-between gap-3">
                <span className={detailLabel}>Location:</span>
                <span className={`${detailValue} text-right`}>
                  {job.location || "Not specified"}
                </span>
              </div>

              <div className="flex justify-between gap-3">
                <span className={detailLabel}>Salary:</span>
                <span className={`${detailValue} text-right`}>
                  {job.salary
                    ? typeof job.salary === "object"
                      ? job.salary.min || job.salary.max
                        ? `${job.salary.min || ""}${
                            job.salary.min && job.salary.max
                              ? " - "
                              : ""
                          }${job.salary.max || ""}`
                        : "Not specified"
                      : job.salary
                    : "Not specified"}
                </span>
              </div>

              <div className="flex justify-between gap-3">
                <span className={detailLabel}>Deadline:</span>
                <span className={detailValue}>
                  {formatDate(job.deadline)}
                </span>
              </div>

              <div className="flex justify-between gap-3">
                <span className={detailLabel}>Vacancies:</span>
                <span className={detailValue}>
                  {job.vacancies || 0} Positions
                </span>
              </div>

              {job.experience && (
                <div className="flex justify-between gap-3">
                  <span className={detailLabel}>Experience:</span>
                  <span className={detailValue}>
                    {job.experience}
                  </span>
                </div>
              )}

              {job.createdAt && (
                <div className="flex justify-between gap-3">
                  <span className={detailLabel}>Posted On:</span>
                  <span className={detailValue}>
                    {formatDate(job.createdAt)}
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
              {Array.isArray(job.skills) && job.skills.length > 0 ? (
                job.skills.map((skill, index) => (
                  <span
                    key={`${skill}-${index}`}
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
                {job.description ||
                  job.about ||
                  "No description provided."}
              </p>
            </div>
          </div>
        </div>

        {/* Employer Action Error */}
        {isEmployer && actionError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
            {actionError}
          </div>
        )}

        {/* Popup Footer */}
        <div className="flex flex-wrap justify-end gap-2 border-t border-stone-100 pt-3">
          {isEmployer ? (
            <>
              <button
                type="button"
                onClick={() => onEdit?.(job)}
                className="flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2 text-xs font-bold text-white transition hover:bg-brand-600"
              >
                <Pencil size={13} />
                Edit
              </button>

              {selectedStatus === "Active" && (
                <button
                  type="button"
                  onClick={onCloseJob}
                  disabled={isClosing}
                  className="flex items-center gap-2 rounded-xl border border-stone-200 px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isClosing ? (
                    <LoaderCircle
                      size={13}
                      className="animate-spin"
                    />
                  ) : (
                    <XCircle size={13} />
                  )}

                  {isClosing ? "Closing..." : "Close Job"}
                </button>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={() => onApply?.(job)}
              disabled={isApplying || isApplied}
              className="rounded-xl bg-brand-500 px-4 py-2 text-xs font-bold text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isApplying
                ? "Applying..."
                : isApplied
                  ? "Already Applied"
                  : "Apply Now"}
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-stone-100 px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-stone-200"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

export default function MyPostedJobs({ onDelete, onClose, onEdit }) {
  const [jobs, setJobs] = useState([]);
  const [filter, setFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedJob, setSelectedJob] = useState(null);

  const [isClosing, setIsClosing] = useState(false);
  const [actionError, setActionError] = useState("");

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
          throw new Error(
            data.message || "Unable to fetch posted jobs."
          );
        }

        console.log("MY JOBS API RESPONSE:", data);
        console.log("TOTAL JOBS RECEIVED:", data.jobs?.length);
        console.log(
          "JOB TITLES:",
          data.jobs?.map((job) => job.title)
        );

        const receivedJobs = Array.isArray(data.jobs)
          ? data.jobs
          : [];

        setJobs(receivedJobs);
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
      if (e.key === "Escape") closePopup();
    };

    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    window.addEventListener("keydown", onKey);

    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [selectedJob]);

  // Filter jobs
  const filteredJobs = jobs.filter((job) => {
    const status = getJobStatus(job.status);

    if (filter === "All") return true;

    return status === filter;
  });

  const closePopup = () => {
    if (isClosing) return;

    setSelectedJob(null);
    setActionError("");
  };

  // Manually close a job
  const handleCloseJob = async () => {
    if (!selectedJob || isClosing) return;

    setActionError("");

    const token =
      localStorage.getItem("careerFluxToken") ||
      sessionStorage.getItem("careerFluxToken");

    if (!token) {
      setActionError("Please login again to close this job.");
      return;
    }

    try {
      setIsClosing(true);

      const response = await fetch(
        `http://localhost:5000/api/jobs/${selectedJob._id}/close`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to close this job."
        );
      }

      const updatedJob = data.job
        ? { ...selectedJob, ...data.job }
        : { ...selectedJob, status: "closed" };

      setJobs((previousJobs) =>
        previousJobs.map((job) =>
          job._id === selectedJob._id ? updatedJob : job
        )
      );

      setSelectedJob(updatedJob);

      onClose?.(selectedJob._id);
    } catch (err) {
      console.error("Close Job Error:", err);
      setActionError(err.message || "Something went wrong.");
    } finally {
      setIsClosing(false);
    }
  };

  // Navigate to original Post Job page for editing
  const handleEditJob = (job) => {
    setSelectedJob(null);
    setActionError("");

    onEdit?.(job);
  };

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
          {filteredJobs.map((job) => (
            <JobCard
              key={job._id}
              job={job}
              company={{
                id: job.companyId,
                name: job.companyName,
                logoUrl: job.companyLogo,
              }}
              variant="employer"
              status={getJobStatus(job.status)}
              skills={Array.isArray(job.skills) ? job.skills : []}
              onView={(selectedJob) => {
                setSelectedJob(selectedJob);
                setActionError("");
              }}
            />
          ))}
        </div>
      )}

      {/* Reused Job Details Popup */}
      {selectedJob && (
        <JobDetailsPopup
          job={selectedJob}
          mode="employer"
          onClose={closePopup}
          onEdit={handleEditJob}
          onCloseJob={handleCloseJob}
          isClosing={isClosing}
          actionError={actionError}
        />
      )}
    </div>
  );
}
