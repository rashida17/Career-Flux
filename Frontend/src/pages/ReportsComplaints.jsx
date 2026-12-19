
import { useEffect, useMemo, useRef, useState } from "react";
import {
  useLocation,
  useNavigate,
  useOutletContext,
} from "react-router-dom";
import {
  UserRound,
  Building2,
  Mail,
  BriefcaseBusiness,
  Flag,
  Search,
} from "lucide-react";

import ConfigForm from "../components/FormLayout";
import { FieldShell } from "../components/FormFields";
import Dropdown from "../components/Dropdown";

const API_BASE = "http://localhost:5000";
const EVIDENCE_ACCEPT = "application/pdf,image/png,image/jpeg";

// Original Career-Flux Job ID format: JOB-2026-0001
const JOB_ID_PATTERN = /^JOB-\d{4}-\d{4}$/i;

const getToken = () =>
  localStorage.getItem("careerFluxToken") ||
  sessionStorage.getItem("careerFluxToken");

const getReadableJobId = (...values) => {
  for (const value of values) {
    if (typeof value !== "string") continue;

    const normalized = value.trim().toUpperCase();

    if (JOB_ID_PATTERN.test(normalized)) {
      return normalized;
    }
  }

  return "";
};

const getCompanyName = (job) => {
  const company = job?.company;

  return (
    job?.companyName ||
    (typeof company === "string" ? company : company?.name) ||
    job?.employer?.companyName ||
    job?.employer?.company?.name ||
    job?.employer?.name ||
    "Company information unavailable"
  );
};

const getCompanyEmail = (job) => {
  const company = job?.company;

  return (
    job?.companyEmail ||
    job?.employerEmail ||
    job?.employer?.email ||
    (typeof company === "object" ? company?.email : "") ||
    "Company email unavailable"
  );
};

// Normalize an application into a job object.
const getApplicationJob = (application) => {
  if (!application) return null;

  const possibleJob =
    application.jobDetails ||
    application.jobData ||
    (typeof application.job === "object"
      ? application.job
      : null);

  if (!possibleJob || typeof possibleJob !== "object") {
    return null;
  }

  const company =
    typeof application.company === "object"
      ? application.company
      : null;

  const employer =
    possibleJob.employer ||
    application.employer ||
    null;

  const jobId = getReadableJobId(
    possibleJob.jobId,
    possibleJob.job_id,
    application.jobId,
    application.job_id
  );

  return {
    ...possibleJob,
    _id: possibleJob._id,
    jobId,

    title:
      possibleJob.title ||
      application.jobTitle ||
      application.title ||
      "Untitled Job",

    companyName:
      possibleJob.companyName ||
      application.companyName ||
      (typeof application.company === "string"
        ? application.company
        : company?.name) ||
      employer?.companyName ||
      employer?.company?.name ||
      employer?.name ||
      possibleJob.employer?.name ||
      "",

    companyEmail:
      possibleJob.companyEmail ||
      application.companyEmail ||
      employer?.email ||
      company?.email ||
      possibleJob.employer?.email ||
      "",

    employer,
  };
};

const JOB_SEEKER_CATEGORIES = [
  "Fake or Scam Job Posting",
  "Misleading Job Description or Salary",
  "Fraudulent Company Information",
  "Unprofessional Behaviour",
  "Harassment or Misconduct",
  "Discrimination or Unfair Treatment",
  "Fee or Payment Demand",
  "No Response After Interview",
  "Other",
];

const EMPLOYER_FIELDS = [
  {
    name: "jobSeekerName",
    label: "Job Seeker Name",
    type: "text",
    icon: UserRound,
    placeholder: "Enter job seeker's full name",
    required: true,
  },
  {
    name: "jobSeekerEmail",
    label: "Job Seeker Email",
    type: "email",
    icon: Mail,
    placeholder: "Enter registered email address",
    required: true,
  },
  {
    name: "category",
    label: "Complaint Category",
    type: "select",
    icon: Flag,
    placeholder: "Select complaint category",
    options: [
      "Fake or Misleading Information",
      "Fraudulent Documents",
      "Unprofessional Behaviour",
      "Harassment or Misconduct",
      "Repeated No-Shows",
      "Spam or Fake Applications",
      "Other",
    ],
    required: true,
  },
  {
    name: "description",
    label: "Complaint Description",
    type: "textarea",
    placeholder: "Explain the issue in detail...",
    rows: 5,
    maxLength: 1000,
    minLength: 20,
    required: true,
  },
  {
    name: "evidence",
    label: "Supporting Evidence",
    type: "file",
    optional: true,
    accept: EVIDENCE_ACCEPT,
    typeLabel: "PDF or Image",
    maxSizeMB: 2,
  },
];

const JOB_SEEKER_DESCRIPTION = {
  name: "description",
  label: "Complaint Description",
  type: "textarea",
  placeholder: "Explain the issue with the job or company in detail...",
  rows: 5,
  maxLength: 1000,
  minLength: 20,
  required: true,
};

const EVIDENCE_FIELD = {
  name: "evidence",
  label: "Supporting Evidence",
  type: "file",
  optional: true,
  accept: EVIDENCE_ACCEPT,
  typeLabel: "PDF or Image",
  maxSizeMB: 2,
};

export default function ReportsComplaints({ role: propRole }) {
  const outlet = useOutletContext() || {};
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const [jobs, setJobs] = useState([]);
  const [loadingJobs, setLoadingJobs] = useState(false);
  const [jobSearch, setJobSearch] = useState("");

  // Prevent simultaneous duplicate submissions.
  const isSubmittingRef = useRef(false);

  const isJobSeeker = useMemo(() => {
    if (propRole) return propRole === "jobseeker";

    if (outlet?.user?.role) {
      return outlet.user.role === "jobseeker";
    }

    return pathname.startsWith("/jobseekerdashboard");
  }, [propRole, outlet?.user?.role, pathname]);

  // Job Seeker: fetch applied jobs.
  // Employer: fetch own posted jobs.
  useEffect(() => {
    let isMounted = true;

    const fetchJobs = async () => {
      setLoadingJobs(true);
      setJobs([]);

      try {
        const token = getToken();

        if (!token) {
          throw new Error("Please log in again.");
        }

        const endpoint = isJobSeeker
          ? `${API_BASE}/api/applications/my`
          : `${API_BASE}/api/jobs/my-jobs`;

        console.log("COMPLAINT JOBS ENDPOINT:", endpoint);

        const response = await fetch(endpoint, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        console.log("COMPLAINT JOBS API RESPONSE:", data);

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to load jobs."
          );
        }

        let receivedJobs = [];

        if (isJobSeeker) {
          const applications = Array.isArray(data)
            ? data
            : data.applications ||
              data.data ||
              data.results ||
              [];

          console.log("MY APPLICATIONS:", applications);

          receivedJobs = applications
            .map((application) => {
              const job = getApplicationJob(application);

              if (!job?._id) {
                console.warn(
                  "Application does not contain a populated job:",
                  application
                );
                return null;
              }

              if (!job.jobId) {
                console.warn(
                  "Original Career-Flux Job ID is missing or has an unexpected format:",
                  application
                );
                return null;
              }

              return job;
            })
            .filter(Boolean);
        } else {
          receivedJobs = Array.isArray(data)
            ? data
            : data.jobs || data.data || [];

          receivedJobs = receivedJobs.map((job) => ({
            ...job,
            jobId: getReadableJobId(
              job.jobId,
              job.job_id
            ),
          }));
        }

        // Keep only jobs with MongoDB IDs and valid Career-Flux Job IDs.
        const validJobs = receivedJobs.filter(
          (job) => job?._id && job?.jobId
        );

        // Remove duplicate jobs.
        const uniqueJobs = Array.from(
          new Map(
            validJobs.map((job) => [
              String(job._id),
              job,
            ])
          ).values()
        );

        console.log("FINAL COMPLAINT JOBS:", uniqueJobs);

        if (isMounted) {
          setJobs(uniqueJobs);
        }
      } catch (error) {
        console.error("FETCH COMPLAINT JOBS ERROR:", error);

        if (isMounted) {
          setJobs([]);
        }
      } finally {
        if (isMounted) {
          setLoadingJobs(false);
        }
      }
    };

    fetchJobs();

    return () => {
      isMounted = false;
    };
  }, [isJobSeeker]);

  // Search jobs by original Job ID, title or company.
  const filteredJobs = useMemo(() => {
    const query = jobSearch.trim().toLowerCase();

    if (!query) return jobs;

    return jobs.filter((job) => {
      const searchableText = [
        job.jobId,
        job.title,
        getCompanyName(job),
      ]
        .join(" ")
        .toLowerCase();

      return searchableText.includes(query);
    });
  }, [jobs, jobSearch]);

  const fields = useMemo(() => {
    if (isJobSeeker) {
      const jobField = {
        name: "job",
        label: "Related Job",
        type: "select",
        required: true,

        render: ({
          label,
          optional,
          error,
          value,
          setValue,
        }) => {
          const selectedJob = jobs.find(
            (job) => String(job._id) === String(value)
          );

          return (
            <FieldShell
              label={label}
              optional={optional}
              error={error}
            >
              <div className="relative mb-2">
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400"
                />

                <input
                  type="search"
                  value={jobSearch}
                  onChange={(e) => setJobSearch(e.target.value)}
                  placeholder="Search by Job ID, title or company..."
                  className="w-full rounded-xl border border-stone-200 bg-white py-3 pl-10 pr-3 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                />
              </div>

              <Dropdown
                id="jobseeker-complaint-job"
                ariaLabel={label}
                value={value || ""}
                onChange={(selectedValue) => {
                  setValue(selectedValue);
                  setJobSearch("");
                }}
                placeholder={
                  loadingJobs
                    ? "Loading your applied jobs..."
                    : jobs.length
                      ? "Select an applied job"
                      : "No applied jobs available"
                }
                icon={BriefcaseBusiness}
                variant="field"
                invalid={Boolean(error)}
                options={[
                  {
                    value: "",
                    label: "Select a job",
                  },
                  ...filteredJobs.map((job) => ({
                    value: job._id,
                    label: `${job.jobId} — ${job.title} | ${getCompanyName(job)}`,
                  })),
                ]}
              />

              <div className="mt-3 h-[124px] overflow-y-auto rounded-xl border border-stone-200 bg-stone-50 p-3">
                {selectedJob ? (
                  <div className="grid grid-cols-1 gap-2">
                    <div className="flex items-start gap-2">
                      <BriefcaseBusiness
                        size={15}
                        className="mt-0.5 shrink-0 text-stone-500"
                      />

                      <div className="min-w-0">
                        <p className="text-[11px] text-stone-500">
                          Job
                        </p>

                        <p className="break-words text-xs font-semibold text-stone-800">
                          {selectedJob.jobId} — {selectedJob.title}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2">
                      <Building2
                        size={15}
                        className="mt-0.5 shrink-0 text-stone-500"
                      />

                      <div className="min-w-0">
                        <p className="text-[11px] text-stone-500">
                          Company Name
                        </p>

                        <p className="break-words text-xs font-semibold text-stone-800">
                          {getCompanyName(selectedJob)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2">
                      <Mail
                        size={15}
                        className="mt-0.5 shrink-0 text-stone-500"
                      />

                      <div className="min-w-0">
                        <p className="text-[11px] text-stone-500">
                          Company Email
                        </p>

                        <p className="break-all text-xs font-semibold text-stone-800">
                          {getCompanyEmail(selectedJob)}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex h-full items-center justify-center text-center text-xs text-stone-500">
                    Select an applied job to view company details.
                  </div>
                )}
              </div>

              {!loadingJobs && jobs.length === 0 && (
                <p className="mt-2 text-xs text-stone-500">
                  You can report a job after applying to it.
                </p>
              )}

              {!loadingJobs &&
                jobs.length > 0 &&
                filteredJobs.length === 0 && (
                  <p className="mt-2 text-xs text-stone-500">
                    No matching applied jobs found.
                  </p>
                )}
            </FieldShell>
          );
        },
      };

      return [
        jobField,
        {
          name: "category",
          label: "Complaint Category",
          type: "select",
          icon: Flag,
          placeholder: "Select complaint category",
          options: JOB_SEEKER_CATEGORIES,
          required: true,
        },
        JOB_SEEKER_DESCRIPTION,
        EVIDENCE_FIELD,
      ];
    }

    // Employer form remains unchanged.
    const jobField = {
      name: "job",
      label: "Related Job",
      type: "select",
      required: true,

      render: ({
        label,
        optional,
        error,
        value,
        setValue,
      }) => (
        <FieldShell
          label={label}
          optional={optional}
          error={error}
        >
          <Dropdown
            id="employer-complaint-job"
            ariaLabel={label}
            value={value || ""}
            onChange={setValue}
            placeholder={
              loadingJobs
                ? "Loading your jobs..."
                : jobs.length
                  ? "Select a job"
                  : "No jobs with Job IDs available"
            }
            icon={BriefcaseBusiness}
            variant="field"
            invalid={Boolean(error)}
            options={[
              { value: "", label: "Select a job" },
              ...jobs.map((job) => ({
                value: job._id,
                label: `${job.jobId} — ${job.title}`,
              })),
            ]}
          />

          {!loadingJobs && jobs.length === 0 && (
            <p className="mt-2 text-xs text-stone-500">
              Only jobs with an assigned Job ID can be linked to a complaint.
            </p>
          )}
        </FieldShell>
      ),
    };

    return [
      EMPLOYER_FIELDS[0],
      EMPLOYER_FIELDS[1],
      jobField,
      ...EMPLOYER_FIELDS.slice(2),
    ];
  }, [
    isJobSeeker,
    jobs,
    loadingJobs,
    filteredJobs,
    jobSearch,
  ]);

  const descriptionText = isJobSeeker
    ? "Select a job you have applied to. Search by Job ID, title or company. Company details will appear automatically."
    : "Select the related job, provide the job seeker's details and explain the issue. Our admin team will review your complaint.";

  // Submit complaint.
  const handleSubmit = async (values) => {
    if (isSubmittingRef.current) {
      console.warn("Duplicate complaint submission prevented.");
      return false;
    }

    isSubmittingRef.current = true;

    try {
      const token = getToken();

      if (!token) {
        throw new Error(
          "Your session has expired. Please log in again."
        );
      }

      if (!values.job) {
        throw new Error("Please select a related job.");
      }

      const selectedJob = jobs.find(
        (job) => String(job._id) === String(values.job)
      );

      if (!selectedJob) {
        throw new Error("Please select a valid related job.");
      }

      if (!selectedJob.jobId) {
        throw new Error("The selected job does not have a valid Job ID.");
      }

      if (!values.category) {
        throw new Error("Please select a complaint category.");
      }

      if (!values.description?.trim()) {
        throw new Error("Please enter your complaint description.");
      }

      const formData = new FormData();

      // Backend receives MongoDB _id, not the readable Job ID.
      formData.append("job", selectedJob._id);
      formData.append("category", values.category);
      formData.append("description", values.description.trim());

      if (!isJobSeeker) {
        formData.append(
          "jobSeekerName",
          String(values.jobSeekerName || "").trim()
        );

        formData.append(
          "jobSeekerEmail",
          String(values.jobSeekerEmail || "").trim()
        );
      }

      if (values.evidence instanceof File) {
        formData.append("evidence", values.evidence);
      }

      const response = await fetch(`${API_BASE}/api/complaints`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await response.json().catch(() => ({}));

      console.log("COMPLAINT STATUS:", response.status);
      console.log("COMPLAINT RESPONSE:", data);

      if (!response.ok) {
        throw new Error(
          data.message ||
            data.error ||
            "Unable to submit your complaint."
        );
      }

      console.log("COMPLAINT SUBMITTED SUCCESSFULLY:", data);

      // Redirect after the success toast has been displayed.
      setTimeout(() => {
        navigate(
          isJobSeeker
            ? "/jobseekerdashboard"
            : "/employerdashboard"
        );
      }, 1500);

      return true;
    } catch (error) {
      console.error("COMPLAINT SUBMISSION ERROR:", error);
      throw error;
    } finally {
      isSubmittingRef.current = false;
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <ConfigForm
        key={isJobSeeker ? "jobseeker-complaint" : "employer-complaint"}
        title="Submit a Complaint"
        description={descriptionText}
        submitLabel="Submit Complaint"
        submitPlacement="header"
        successMessage="Your complaint has been submitted successfully!"
        columns={2}
        fields={fields}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
