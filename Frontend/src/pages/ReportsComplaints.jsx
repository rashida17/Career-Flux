
import { useState } from "react";
import {
  UserRound,
  Mail,
  BriefcaseBusiness,
  Flag,
  X,
} from "lucide-react";

import ConfigForm from "../components/FormLayout";

// Complaint Form Fields
const fields = [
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
    accept: "application/pdf,image/png,image/jpeg",
    typeLabel: "PDF or Image",
    maxSizeMB: 2,
  },
];

export default function ReportsComplaints() {
  const [success, setSuccess] = useState("");
  const [messageType, setMessageType] = useState("success");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (values) => {
    setSuccess("");
    setLoading(true);

    try {
      const token =
        localStorage.getItem("careerFluxToken") ||
        sessionStorage.getItem("careerFluxToken");

      if (!token) {
        throw new Error("Please login first to submit a complaint.");
      }

      const formData = new FormData();

      Object.entries(values).forEach(([key, value]) => {
        if (value !== null && value !== undefined) {
          formData.append(key, value);
        }
      });

      const response = await fetch(
        "http://localhost:5000/api/complaints",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to submit complaint."
        );
      }

      setMessageType("success");
      setSuccess(
        data.message || "Your complaint has been submitted successfully!"
      );
    } catch (error) {
      setMessageType("error");
      setSuccess(
        error.message || "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">

      {/* Action feedback */}
      {success && (
        <div
          role={messageType === "success" ? "status" : "alert"}
          className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
            messageType === "success"
              ? "border-brand-200 bg-brand-50 text-brand-800"
              : "border-red-200 bg-red-50 text-red-600"
          }`}
        >
          <p>{success}</p>

          <button
            type="button"
            onClick={() => setSuccess("")}
            aria-label="Dismiss message"
            className="shrink-0"
          >
            <X size={17} />
          </button>
        </div>
      )}

      <ConfigForm
        title="Submit a Complaint"
        description="Provide the job seeker's details and explain the issue. Our admin team will review your complaint."
        submitLabel={loading ? "Submitting..." : "Submit Complaint"}
        submitPlacement="header"
        columns={2}
        fields={fields}
        onSubmit={handleSubmit}
      />

    </div>
  );
}
