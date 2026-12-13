
import { useState } from "react";
import {
  MapPin,
  Banknote,
  Clock3,
  ArrowRight,
  FileText,
  X,
  BriefcaseBusiness,
} from "lucide-react";

const defaultJobs = [
  {
    id: 1,
    title: "Frontend Developer Intern",
    company: "Tech Solutions",
    location: "Lahore, Pakistan",
    salary: "PKR 25,000 - 35,000",
    postedTime: "2 days ago",
    type: "Internship",
    description:
      "We are looking for a passionate Frontend Developer Intern with basic knowledge of React, JavaScript, HTML, and CSS.",
  },
  {
    id: 2,
    title: "Junior Software Engineer",
    company: "Digital Innovations",
    location: "Remote",
    salary: "PKR 50,000 - 70,000",
    postedTime: "1 day ago",
    type: "Full Time",
    description:
      "Join our development team as a Junior Software Engineer. You will work on web applications and collaborate with experienced developers.",
  },
  {
    id: 3,
    title: "QA Engineering Intern",
    company: "Software House",
    location: "Islamabad, Pakistan",
    salary: "PKR 20,000 - 30,000",
    postedTime: "3 days ago",
    type: "Internship",
    description:
      "Looking for a QA Engineering Intern interested in software testing, test cases, and quality assurance.",
  },
];

function CompanyAvatar({ company }) {
  const initials = company
    .split(" ")
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#F2E5E0] bg-[#FCF3F0] text-sm font-bold text-[#C84B31]">
      {initials}
    </div>
  );
}

function JobMeta({ icon: Icon, children }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-stone-500">
      <Icon size={13} className="shrink-0 text-stone-400" />
      <span>{children}</span>
    </span>
  );
}

export default function RecommendedJobs({
  user,
  jobs = defaultJobs,
  onNavigate,
  onApplyJob,
}) {
  const [selectedJob, setSelectedJob] = useState(null);
  const [showCvModal, setShowCvModal] = useState(false);
  const [appliedJobs, setAppliedJobs] = useState([]);

  const hasUserSkills = user?.skills?.length > 0;
  const hasCv = Boolean(user?.cv || user?.resume);

  const handleApplyClick = (e, job) => {
    e.stopPropagation();

    if (!hasCv) {
      setSelectedJob(job);
      setShowCvModal(true);
      return;
    }

    if (appliedJobs.includes(job.id)) return;

    setAppliedJobs((previous) => [...previous, job.id]);
    onApplyJob?.(job);
  };

  const handleViewJob = (job) => {
    setSelectedJob(job);
  };

  const closeModal = () => {
    setSelectedJob(null);
    setShowCvModal(false);
  };

  return (
    <>
      <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">

        {/* SECTION HEADER */}
        <div className="flex items-center justify-between gap-3 border-b border-stone-100 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold tracking-tight text-stone-900">
                {hasUserSkills
                  ? "Recommended Jobs"
                  : "Explore Opportunities"}
              </h2>

              {hasUserSkills && (
                <span className="hidden rounded-full bg-[#FCF1ED] px-2 py-0.5 text-[10px] font-semibold text-[#C84B31] sm:inline-flex">
                  For you
                </span>
              )}
            </div>

            <p className="mt-1 text-xs text-stone-500">
              {hasUserSkills
                ? "Opportunities based on your skills and profile."
                : "Explore jobs and internships matching your interests."}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate?.("Find Jobs")}
            className="flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold text-[#C84B31] transition hover:bg-[#FCF3F0]"
          >
            View all
            <ArrowRight size={14} />
          </button>
        </div>

        {/* JOB LIST */}
        <div className="px-5 sm:px-6">
          {jobs.length > 0 ? (
            jobs.map((job, index) => {
              const isApplied = appliedJobs.includes(job.id);

              return (
                <article
                  key={job.id}
                  onClick={() => handleViewJob(job)}
                  className={`group cursor-pointer py-4 transition-colors hover:bg-[#FDFBF9] sm:py-5 ${
                    index !== jobs.length - 1
                      ? "border-b border-stone-100"
                      : ""
                  }`}
                >
                  <div className="flex items-start gap-3 sm:gap-4">

                    {/* COMPANY AVATAR */}
                    <CompanyAvatar company={job.company} />

                    {/* JOB DETAILS */}
                    <div className="min-w-0 flex-1">

                      {/* TITLE + COMPANY */}
                      <div className="flex flex-col gap-1">
                        <h3 className="truncate text-sm font-bold text-stone-800 transition-colors group-hover:text-[#C84B31]">
                          {job.title}
                        </h3>

                        <p className="text-xs font-medium text-stone-500">
                          {job.company}
                        </p>
                      </div>

                      {/* JOB METADATA */}
                      <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2">
                        <JobMeta icon={MapPin}>
                          {job.location}
                        </JobMeta>

                        {job.salary && (
                          <JobMeta icon={Banknote}>
                            {job.salary}
                          </JobMeta>
                        )}

                        <JobMeta icon={Clock3}>
                          {job.postedTime}
                        </JobMeta>
                      </div>

                      {/* SKILLS - ONLY WHEN AVAILABLE */}
                      {job.skills?.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {job.skills.slice(0, 4).map((skill) => (
                            <span
                              key={skill}
                              className="rounded-md border border-stone-200 bg-white px-2 py-1 text-[10px] font-medium text-stone-600"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* BOTTOM ACTIONS */}
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-md bg-[#FCF1ED] px-2.5 py-1 text-[10px] font-semibold text-[#C84B31]">
                          {job.type}
                        </span>

                        <button
                          type="button"
                          onClick={(e) => handleApplyClick(e, job)}
                          disabled={isApplied}
                          className={`inline-flex items-center justify-center rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                            isApplied
                              ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "bg-[#C84B31] text-white hover:bg-[#A93823]"
                          }`}
                        >
                          {isApplied ? (
                            "Applied ✓"
                          ) : (
                            <>
                              Apply now
                              <ArrowRight size={13} className="ml-1.5" />
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })
          ) : (
            /* EMPTY STATE */
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-stone-50 text-stone-400">
                <BriefcaseBusiness size={22} />
              </div>

              <h3 className="text-sm font-semibold text-stone-800">
                No opportunities available
              </h3>

              <p className="mt-1 max-w-xs text-xs leading-5 text-stone-500">
                New jobs and internships will appear here when they become
                available.
              </p>

              <button
                type="button"
                onClick={() => onNavigate?.("Find Jobs")}
                className="mt-4 text-xs font-semibold text-[#C84B31] hover:text-[#A93823]"
              >
                Explore all jobs →
              </button>
            </div>
          )}
        </div>

        {/* FOOTER */}
        {jobs.length > 0 && (
          <div className="border-t border-stone-100 px-5 py-3 sm:px-6">
            <button
              type="button"
              onClick={() => onNavigate?.("Find Jobs")}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C84B31] transition hover:text-[#A93823]"
            >
              Explore more opportunities
              <ArrowRight size={13} />
            </button>
          </div>
        )}
      </section>

      {/* JOB DETAILS MODAL */}
      {selectedJob && !showCvModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]"
          onClick={closeModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="job-modal-title"
            className="w-full max-w-lg rounded-2xl border border-stone-100 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3">
                <CompanyAvatar company={selectedJob.company} />

                <div className="min-w-0">
                  <h2
                    id="job-modal-title"
                    className="text-lg font-bold text-stone-900"
                  >
                    {selectedJob.title}
                  </h2>

                  <p className="mt-1 text-sm text-stone-500">
                    {selectedJob.company}
                  </p>
                </div>
              </div>

              <button
                type="button"
                aria-label="Close job details"
                onClick={closeModal}
                className="shrink-0 rounded-lg p-2 text-stone-400 transition hover:bg-stone-100 hover:text-stone-700"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mb-5 flex flex-wrap gap-3">
              <JobMeta icon={MapPin}>
                {selectedJob.location}
              </JobMeta>

              {selectedJob.salary && (
                <JobMeta icon={Banknote}>
                  {selectedJob.salary}
                </JobMeta>
              )}

              <span className="rounded-md bg-[#FCF1ED] px-2.5 py-1 text-[10px] font-semibold text-[#C84B31]">
                {selectedJob.type}
              </span>
            </div>

            <div className="border-t border-stone-100 pt-5">
              <h3 className="mb-2 text-sm font-bold text-stone-800">
                Job Description
              </h3>

              <p className="text-sm leading-6 text-stone-600">
                {selectedJob.description}
              </p>
            </div>

            <button
              type="button"
              onClick={(e) => handleApplyClick(e, selectedJob)}
              disabled={appliedJobs.includes(selectedJob.id)}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#C84B31] py-3 text-sm font-semibold text-white transition hover:bg-[#A93823] disabled:cursor-default disabled:bg-emerald-600"
            >
              {appliedJobs.includes(selectedJob.id)
                ? "Applied ✓"
                : "Apply now"}
            </button>
          </div>
        </div>
      )}

      {/* CV REQUIRED MODAL */}
      {showCvModal && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]"
          onClick={closeModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cv-modal-title"
            className="w-full max-w-sm rounded-2xl border border-stone-100 bg-white p-6 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FCF1ED] text-[#C84B31]">
              <FileText size={25} />
            </div>

            <h2
              id="cv-modal-title"
              className="text-lg font-bold text-stone-900"
            >
              Upload your CV
            </h2>

            <p className="mt-2 text-sm leading-6 text-stone-500">
              Please upload your CV to your profile before applying for this
              opportunity.
            </p>

            <button
              type="button"
              onClick={() => {
                setShowCvModal(false);
                setSelectedJob(null);
                onNavigate?.("My Profile");
              }}
              className="mt-5 w-full rounded-xl bg-[#C84B31] py-3 text-sm font-semibold text-white transition hover:bg-[#A93823]"
            >
              Go to My Profile
            </button>

            <button
              type="button"
              onClick={closeModal}
              className="mt-3 rounded-lg px-4 py-2 text-xs font-semibold text-stone-500 transition hover:bg-stone-50 hover:text-stone-800"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </>
  );
}
