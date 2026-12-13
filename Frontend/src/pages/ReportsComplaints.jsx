import { useMemo, useState } from "react";
import { useLocation, useOutletContext } from "react-router-dom";
import {
  UserRound,
  Building2,
  Mail,
  BriefcaseBusiness,
  Flag,
} from "lucide-react";

import ConfigForm from "../components/FormLayout";

const JOB_SEEKER_FIELDS = [
  {
    name: "companyName",
    label: "Company Name",
    type: "text",
    icon: Building2,
    placeholder: "Enter company name",
    required: true,
  },
  {
    name: "companyEmail",
    label: "Company Email",
    type: "email",
    icon: Mail,
    placeholder: "Enter company email address",
    required: true,
  },
  {
    name: "jobTitle",
    label: "Related Job Title",
    type: "text",
    icon: BriefcaseBusiness,
    placeholder: "Enter job title you applied for or viewed",
    required: true,
  },
  {
    name: "category",
    label: "Complaint Category",
    type: "select",
    icon: Flag,
    placeholder: "Select complaint category",
    options: [
      "Fake or Scam Job Posting",
      "Misleading Job Description or Salary",
      "Unprofessional Behaviour or Harassment",
      "Ghosting / No Response After Interview",
      "Unfair Treatment or Discrimination",
      "Fee or Payment Demand",
      "Other",
    ],
    required: true,
  },
  {
    name: "description",
    label: "Complaint Description",
    type: "textarea",
    placeholder: "Explain the issue with the job or company in detail...",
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
    accept: ".pdf,.png,.jpg,.jpeg",
    typeLabel: "PDF or Image",
    maxSizeMB: 5,
  },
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
    name: "jobTitle",
    label: "Related Job Title",
    type: "text",
    icon: BriefcaseBusiness,
    placeholder: "Enter job title",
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
    accept: ".pdf,.png,.jpg,.jpeg",
    typeLabel: "PDF or Image",
    maxSizeMB: 2,
  },
];

export default function ReportsComplaints({ role: propRole }) {
  const outlet = useOutletContext() || {};
  const { pathname } = useLocation();
  const [success, setSuccess] = useState("");

  const isJobSeeker = useMemo(() => {
    if (propRole) return propRole === "jobseeker";
    if (outlet?.user?.role) return outlet.user.role === "jobseeker";
    return pathname.startsWith("/jobseekerdashboard");
  }, [propRole, outlet?.user?.role, pathname]);

  const fields = isJobSeeker ? JOB_SEEKER_FIELDS : EMPLOYER_FIELDS;

  const descriptionText = isJobSeeker
    ? "Provide the company and job details and explain the issue. Our admin team will review your complaint."
    : "Provide the job seeker's details and explain the issue. Our admin team will review your complaint.";

  const handleSubmit = (values) => {
    console.log(
      isJobSeeker ? "Job Seeker Complaint:" : "Employer Complaint:",
      { ...values, reporterRole: isJobSeeker ? "jobseeker" : "employer" }
    );

    setSuccess("Your complaint has been submitted successfully!");
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {success && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
          {success}
        </div>
      )}

      <ConfigForm
        key={isJobSeeker ? "jobseeker-complaint" : "employer-complaint"}
        title="Submit a Complaint"
        description={descriptionText}
        submitLabel="Submit Complaint"
        submitPlacement="header"
        columns={2}
        fields={fields}
        onSubmit={handleSubmit}
      />
    </div>
  );
}