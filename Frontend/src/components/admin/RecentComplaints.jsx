
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createPortal } from "react-dom";
import {
  Search,
  MessageSquareWarning,
  X,
  FileText,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import LiveCount from "../LiveCount";

export default function RecentComplaints({ showAll = false }) {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [complaintList, setComplaintList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [selectedStatus, setSelectedStatus] = useState("");
  const [adminNote, setAdminNote] = useState("");
  const [saving, setSaving] = useState(false);

  const [notice, setNotice] = useState("");
  const [noticeType, setNoticeType] = useState("success");

  const getToken = () =>
    localStorage.getItem("careerFluxToken") ||
    sessionStorage.getItem("careerFluxToken");

  // Toast auto-dismiss
  useEffect(() => {
    if (!notice) return;

    const timer = setTimeout(() => {
      setNotice("");
    }, 2800);

    return () => clearTimeout(timer);
  }, [notice]);

  // Fetch all complaints
  useEffect(() => {
    const fetchComplaints = async () => {
      try {
        const token = getToken();

        if (!token) {
          setError("Please login as an admin.");
          return;
        }

        const response = await fetch(
          "http://localhost:5000/api/complaints",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Failed to fetch complaints."
          );
        }

        setComplaintList(data.complaints || []);
      } catch (err) {
        setError(err.message || "Something went wrong.");
      } finally {
        setLoading(false);
      }
    };

    fetchComplaints();
  }, []);

  // Dashboard: only last 24 hours.
  // All Reports page: show every complaint.
  const complaintsToDisplay = showAll
    ? complaintList
    : complaintList.filter((complaint) => {
        if (!complaint.createdAt) return false;

        const createdAt = new Date(complaint.createdAt).getTime();
        const now = Date.now();
        const last24Hours = now - 24 * 60 * 60 * 1000;

        return (
          !Number.isNaN(createdAt) &&
          createdAt >= last24Hours &&
          createdAt <= now
        );
      });

  // Search complaints
  const filteredComplaints = complaintsToDisplay.filter((complaint) => {
    const submitterName =
      complaint.submitter?.name ||
      complaint.submittedBy?.name ||
      complaint.jobSeekerName ||
      complaint.companyName ||
      "";

    const submitterEmail =
      complaint.submitter?.email ||
      complaint.submittedBy?.email ||
      "";

    const searchContent = [
      complaint._id,
      submitterName,
      submitterEmail,
      complaint.category,
      complaint.status,
      complaint.jobTitle,
      complaint.companyName,
      complaint.jobSeekerName,
      complaint.companyEmail,
      complaint.jobSeekerEmail,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return searchContent.includes(search.toLowerCase().trim());
  });

  // Submitter details
  const getSubmitterName = (complaint) =>
    complaint.submitter?.name ||
    complaint.submittedBy?.name ||
    complaint.jobSeekerName ||
    complaint.companyName ||
    "Unknown User";

  const getSubmitterPhoto = (complaint) =>
    complaint.submitter?.photo || "";

  const getSubmitterEmail = (complaint) =>
    complaint.submitter?.email ||
    complaint.submittedBy?.email ||
    "";

  // Get submitter profile URL
  const getSubmitterProfilePath = (complaint) => {
    const role =
      complaint.submitter?.role ||
      complaint.submittedBy?.role ||
      complaint.submittedByRole;

    if (role === "jobseeker") {
      const userId = complaint.submittedBy?._id;

      return userId
        ? `/jobseeker/public-profile?seekerId=${encodeURIComponent(
            userId
          )}&from=admin`
        : null;
    }

    if (
      role === "employer" &&
      complaint.submitter?.isCompanyProfile &&
      complaint.submitter?.companyId
    ) {
      return `/company/${complaint.submitter.companyId}`;
    }

    return null;
  };

  const getInitials = (name) => {
    if (!name || name === "Unknown User") return "U";

    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase();
  };

  // Render submitter name and photo
  const renderSubmitterIdentity = (complaint, size = "h-9 w-9") => {
    const name = getSubmitterName(complaint);
    const photo = getSubmitterPhoto(complaint);
    const profilePath = getSubmitterProfilePath(complaint);

    const photoContent = photo ? (
      <img
        src={photo}
        alt={name}
        onError={(event) => {
          event.currentTarget.style.display = "none";

          const fallback =
            event.currentTarget.nextElementSibling;

          if (fallback) {
            fallback.style.display = "flex";
          }
        }}
        className={`${size} shrink-0 rounded-full border border-stone-200 object-cover`}
      />
    ) : null;

    const fallbackContent = (
      <div
        className={`${
          photo ? "hidden" : "flex"
        } ${size} shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-600`}
      >
        {getInitials(name)}
      </div>
    );

    const nameContent = (
      <span className="block max-w-full truncate text-left text-sm font-semibold text-slate-500 transition hover:text-brand-600 hover:underline">
        {name}
      </span>
    );

    if (profilePath) {
      return (
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(profilePath)}
            title="View public profile"
            aria-label={`View ${name} public profile`}
            className="shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300"
          >
            {photoContent}
            {fallbackContent}
          </button>

          <button
            type="button"
            onClick={() => navigate(profilePath)}
            title="View public profile"
            className="block min-w-0 max-w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300"
          >
            {nameContent}
          </button>
        </div>
      );
    }

    return (
      <div className="flex min-w-0 items-center gap-3">
        {photoContent}
        {fallbackContent}

        <span className="text-sm font-semibold text-slate-800">
          {name}
        </span>
      </div>
    );
  };

  // Open complaint details
  const openDetails = (complaint) => {
    setSelectedComplaint(complaint);
    setSelectedStatus(complaint.status);
    setAdminNote(complaint.adminNote || "");
  };

  // Update complaint status
  const handleStatusUpdate = async () => {
    if (!selectedComplaint || saving) return;

    try {
      setSaving(true);
      setNotice("");

      const token = getToken();

      if (!token) {
        throw new Error("Please login as an admin.");
      }

      const response = await fetch(
        `http://localhost:5000/api/complaints/${selectedComplaint._id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            status: selectedStatus,
            adminNote,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to update complaint."
        );
      }

      // Preserve submitter details returned by the GET API
      setComplaintList((current) =>
        current.map((complaint) =>
          complaint._id === selectedComplaint._id
            ? {
                ...complaint,
                ...data.complaint,
                submitter:
                  data.complaint?.submitter ||
                  complaint.submitter,
              }
            : complaint
        )
      );

      setSelectedComplaint(null);

      setNotice(
        data.message || "Complaint status updated successfully!"
      );
      setNoticeType("success");

      // Redirect to Admin Dashboard
      setTimeout(() => {
        navigate("/admin");
      }, 1200);
    } catch (err) {
      setNotice(err.message || "Something went wrong.");
      setNoticeType("error");
    } finally {
      setSaving(false);
    }
  };

  const statusStyles = {
    Pending: "bg-brand-50 text-brand-600",
    "Under Review": "bg-amber-50 text-amber-600",
    Resolved: "bg-green-50 text-green-600",
    Rejected: "bg-red-50 text-red-600",
  };

  // Evidence URL
  const evidencePath = selectedComplaint?.evidence?.filePath;

  const evidenceUrl = evidencePath
    ? /^https?:\/\//i.test(evidencePath)
      ? evidencePath
      : `http://localhost:5000/uploads/complaints/${encodeURIComponent(
          evidencePath.split(/[\\/]/).pop()
        )}`
    : null;

  const fieldClass =
    "w-full rounded-xl border border-stone-200 bg-cream px-3 py-2.5 text-xs font-semibold text-slate-800 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100";

  return (
    <>
      <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-soft sm:p-6">
        {/* Heading */}
        <div className="mb-2 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              {showAll
                ? "All Reports & Complaints"
                : "Recent Reports & Complaints"}
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              {showAll
                ? "All issues reported by platform users"
                : "Latest issues reported by platform users in the last 24 hours"}
            </p>
          </div>

          {/* Search and Navigation */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label className="relative block w-full sm:max-w-xs">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search complaints..."
                className="w-full rounded-xl border border-stone-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              />
            </label>

            {!showAll && (
              <button
                type="button"
                onClick={() =>
                  navigate("/admin/reports-complaints")
                }
                className="whitespace-nowrap rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600"
              >
                View All
              </button>
            )}
          </div>
        </div>

        {/* LiveCount only on Reports & Complaints page */}
        {showAll && !loading && !error && (
          <div className="mb-2">
            <LiveCount>
              Showing {filteredComplaints.length} of{" "}
              {complaintsToDisplay.length} complaints
            </LiveCount>
          </div>
        )}

        {/* Complaints Table */}
        <div className="overflow-x-auto rounded-xl border border-stone-200">
          <table className="w-full min-w-[650px] text-left">
            <thead className="bg-stone-50">
              <tr className="border-b border-stone-200">
                <th className="px-4 py-3 text-xs font-semibold text-slate-500">
                  ID
                </th>

                <th className="px-4 py-3 text-xs font-semibold text-slate-500">
                  Name
                </th>

                <th className="px-4 py-3 text-xs font-semibold text-slate-500">
                  Issue
                </th>

                <th className="px-4 py-3 text-xs font-semibold text-slate-500">
                  Status
                </th>

                <th className="px-4 py-3 text-center text-xs font-semibold text-slate-500">
                  Action
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-stone-100">
              {loading ? (
                <tr>
                  <td
                    colSpan="5"
                    className="px-4 py-10 text-center text-sm text-slate-500"
                  >
                    Loading complaints...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td
                    colSpan="5"
                    className="px-4 py-10 text-center text-sm text-red-500"
                  >
                    {error}
                  </td>
                </tr>
              ) : filteredComplaints.length > 0 ? (
                filteredComplaints.map((complaint) => (
                  <tr
                    key={complaint._id}
                    className="transition hover:bg-brand-50/30"
                  >
                    <td className="whitespace-nowrap px-4 py-3 text-xs font-medium text-slate-500">
                      #{complaint._id.slice(-6).toUpperCase()}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3">
                      {renderSubmitterIdentity(complaint)}
                    </td>

                    <td className="px-4 py-3 text-sm text-slate-600">
                      {complaint.category}
                    </td>

                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${
                          statusStyles[complaint.status] ||
                          "bg-stone-100 text-slate-600"
                        }`}
                      >
                        {complaint.status}
                      </span>
                    </td>

                    <td className="px-4 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => openDetails(complaint)}
                        className="rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-brand-500 hover:bg-brand-50 hover:text-brand-600"
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan="5"
                    className="px-4 py-10 text-center text-sm text-slate-500"
                  >
                    {search.trim()
                      ? "No matching complaints found."
                      : showAll
                      ? "No complaints found."
                      : "No complaints found in the last 24 hours."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Complaint Details Popup */}
      {selectedComplaint &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
            onClick={() => !saving && setSelectedComplaint(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="complaint-title"
              onClick={(event) => event.stopPropagation()}
              className="custom-popup-scrollbar max-h-[90vh] w-full max-w-md space-y-4 overflow-y-auto overscroll-contain rounded-2xl border border-stone-200 bg-white p-6 opacity-100 shadow-floating"
            >
              {/* Popup Header */}
              <div className="flex items-start justify-between border-b border-stone-100 pb-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
                    <MessageSquareWarning size={16} />
                  </div>

                  <div>
                    <h3
                      id="complaint-title"
                      className="text-sm font-bold text-slate-900"
                    >
                      Complaint Details
                    </h3>

                    <p className="text-[11px] text-slate-400">
                      Review and manage reported complaint
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedComplaint(null)}
                  aria-label="Close"
                  disabled={saving}
                  className="text-slate-400 transition hover:text-slate-600 disabled:opacity-50"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                {/* Complaint ID */}
                <div className="flex justify-between gap-3">
                  <span className="font-bold text-slate-400">
                    Complaint ID:
                  </span>

                  <span className="font-bold text-slate-900">
                    #{selectedComplaint._id.slice(-6).toUpperCase()}
                  </span>
                </div>

                {/* Complaint Submitter */}
                <div className="space-y-2 rounded-xl border border-stone-200 bg-cream p-3">
                  <p className="font-bold text-brand-600">
                    Submitted By
                  </p>

                  {renderSubmitterIdentity(selectedComplaint, "h-10 w-10")}

                  <div className="pl-[52px]">
                    <p className="truncate text-[11px] text-slate-500">
                      {getSubmitterEmail(selectedComplaint) ||
                        "No email available"}
                    </p>

                    <p className="capitalize text-[11px] text-slate-400">
                      {selectedComplaint.submitter?.role ||
                        selectedComplaint.submittedBy?.role ||
                        ""}
                    </p>
                  </div>
                </div>

                {/* Reported Person / Company */}
                <div className="space-y-2 rounded-xl border border-stone-200 bg-cream p-3">
                  <p className="font-bold text-brand-600">
                    Complaint Information
                  </p>

                  {selectedComplaint.submitter?.role === "jobseeker" ? (
                    <>
                      <div className="flex justify-between gap-3">
                        <span className="font-bold text-slate-400">
                          Reported Company:
                        </span>

                        <span className="text-right font-bold text-slate-900">
                          {selectedComplaint.companyName || "Not available"}
                        </span>
                      </div>

                      <div className="flex justify-between gap-3">
                        <span className="font-bold text-slate-400">
                          Company Email:
                        </span>

                        <span className="break-all text-right font-bold text-slate-900">
                          {selectedComplaint.companyEmail || "Not available"}
                        </span>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex justify-between gap-3">
                        <span className="font-bold text-slate-400">
                          Reported Job Seeker:
                        </span>

                        <span className="text-right font-bold text-slate-900">
                          {selectedComplaint.jobSeekerName || "Not available"}
                        </span>
                      </div>

                      <div className="flex justify-between gap-3">
                        <span className="font-bold text-slate-400">
                          Job Seeker Email:
                        </span>

                        <span className="break-all text-right font-bold text-slate-900">
                          {selectedComplaint.jobSeekerEmail || "Not available"}
                        </span>
                      </div>
                    </>
                  )}

                  <div className="flex justify-between gap-3">
                    <span className="font-bold text-slate-400">
                      Job Title:
                    </span>

                    <span className="text-right font-bold text-slate-900">
                      {selectedComplaint.jobTitle || "Not available"}
                    </span>
                  </div>

                  <div className="flex justify-between gap-3">
                    <span className="font-bold text-slate-400">
                      Category:
                    </span>

                    <span className="text-right font-bold text-slate-900">
                      {selectedComplaint.category}
                    </span>
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="mb-1 block font-bold text-slate-700">
                    Complaint Description
                  </label>

                  <div
                    className={`${fieldClass} max-h-28 overflow-y-auto whitespace-pre-wrap font-medium leading-relaxed`}
                  >
                    {selectedComplaint.description}
                  </div>
                </div>

                {/* Evidence */}
                <div>
                  <label className="mb-1 block font-bold text-slate-700">
                    Supporting Evidence
                  </label>

                  {evidenceUrl ? (
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-cream p-3">
                      <div className="flex min-w-0 items-center gap-2">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
                          <FileText size={16} />
                        </div>

                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-slate-800">
                            {selectedComplaint.evidence.fileName}
                          </p>

                          <p className="text-[11px] text-slate-400">
                            {selectedComplaint.evidence.mimeType}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 gap-3">
                        <a
                          href={evidenceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-bold text-brand-500 transition hover:text-brand-600"
                        >
                          View
                        </a>

                        <a
                          href={evidenceUrl}
                          download={selectedComplaint.evidence.fileName}
                          className="text-xs font-bold text-slate-600 transition hover:text-brand-500"
                        >
                          Download
                        </a>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-stone-200 bg-cream p-3 text-xs text-slate-400">
                      No evidence attached.
                    </div>
                  )}
                </div>

                {/* Complaint Status */}
                <div>
                  <label className="mb-1 block font-bold text-slate-700">
                    Complaint Status
                  </label>

                  <div className="relative">
                    <select
                      value={selectedStatus}
                      onChange={(event) =>
                        setSelectedStatus(event.target.value)
                      }
                      disabled={saving}
                      className={`${fieldClass} appearance-none cursor-pointer pr-10`}
                    >
                      <option value="Pending">Pending</option>
                      <option value="Under Review">Under Review</option>
                      <option value="Resolved">Resolved</option>
                      <option value="Rejected">Rejected</option>
                    </select>

                    <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-slate-500">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="m6 9 6 6 6-6" />
                      </svg>
                    </span>
                  </div>
                </div>

                {/* Admin Note */}
                <div>
                  <label className="mb-1 block font-bold text-slate-700">
                    Admin Note (Optional)
                  </label>

                  <textarea
                    rows={3}
                    value={adminNote}
                    onChange={(event) => setAdminNote(event.target.value)}
                    disabled={saving}
                    placeholder="Write an internal note about this complaint..."
                    className={`${fieldClass} font-medium`}
                  />
                </div>
              </div>

              {/* Popup Footer */}
              <div className="flex justify-end gap-2 border-t border-stone-100 pt-3">
                <button
                  type="button"
                  onClick={() => setSelectedComplaint(null)}
                  disabled={saving}
                  className="rounded-xl bg-stone-100 px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-stone-200 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleStatusUpdate}
                  disabled={saving}
                  className="rounded-xl bg-brand-500 px-5 py-2 text-xs font-bold text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Employer Dashboard Style Toast */}
      {notice &&
        createPortal(
          <div
            role={noticeType === "success" ? "status" : "alert"}
            className="fixed bottom-5 right-5 z-[999999] flex items-center gap-2 rounded-xl bg-brand-800 px-4 py-3 text-xs text-white shadow-floating"
          >
            {noticeType === "success" ? (
              <CheckCircle2 size={15} className="shrink-0 text-brand-200" />
            ) : (
              <AlertCircle size={15} className="shrink-0 text-white" />
            )}

            <span>{notice}</span>
          </div>,
          document.body
        )}
    </>
  );
}
