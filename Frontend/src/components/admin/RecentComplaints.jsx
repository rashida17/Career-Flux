
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createPortal } from "react-dom";
import {
  Search,
  MessageSquareWarning,
  X,
  FileText,
} from "lucide-react";

export default function RecentComplaints() {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [complaintList, setComplaintList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [selectedStatus, setSelectedStatus] = useState("");
  const [adminNote, setAdminNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [modalError, setModalError] = useState("");

  const getToken = () =>
    localStorage.getItem("careerFluxToken") ||
    sessionStorage.getItem("careerFluxToken");

  // Fetch complaints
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
          throw new Error(data.message || "Failed to fetch complaints.");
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

  // Search complaints
  const filteredComplaints = complaintList.filter((complaint) =>
    `${complaint._id} ${complaint.jobSeekerName} ${complaint.category} ${complaint.status}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  // Open complaint details
  const openDetails = (complaint) => {
    setSelectedComplaint(complaint);
    setSelectedStatus(complaint.status);
    setAdminNote(complaint.adminNote || "");
    setModalError("");
    setSuccessMessage("");
  };

  // Update complaint status
  const handleStatusUpdate = async () => {
    try {
      setSaving(true);
      setModalError("");
      setSuccessMessage("");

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
        throw new Error(data.message || "Failed to update complaint.");
      }

      setComplaintList((current) =>
        current.map((complaint) =>
          complaint._id === selectedComplaint._id
            ? data.complaint
            : complaint
        )
      );

      setSelectedComplaint(data.complaint);
      setSelectedStatus(data.complaint.status);
      setAdminNote(data.complaint.adminNote || "");

      // Show success message
      setSuccessMessage(
        data.message || "Complaint status updated successfully!"
      );

      // Redirect after 1.5 seconds
      setTimeout(() => {
        navigate("/admin");
      }, 1500);

    } catch (err) {
      setModalError(err.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  // Complaint status styling
  const statusStyles = {
    Pending: "bg-brand-50 text-brand-600",
    "Under Review": "bg-amber-50 text-amber-600",
    Resolved: "bg-green-50 text-green-600",
    Rejected: "bg-red-50 text-red-600",
  };

  // Evidence file URL
  // Cloudinary URL is used directly.
  // Old local file paths are also supported.
  const evidencePath = selectedComplaint?.evidence?.filePath;

  const evidenceUrl = evidencePath
    ? /^https?:\/\//i.test(evidencePath)
      ? evidencePath
      : `http://localhost:5000/uploads/complaints/${encodeURIComponent(
          evidencePath.split(/[\\/]/).pop()
        )}`
    : null;

  // Same field styling as Candidate Invitation Modal
  const fieldClass =
    "w-full rounded-xl border border-stone-200 bg-cream px-3 py-2.5 text-xs font-semibold text-slate-800 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100";

  return (
    <>
      <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-soft sm:p-6">

        {/* Heading */}
        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              Recent Reports & Complaints
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Latest issues reported by platform users
            </p>
          </div>

          {/* Search and View All */}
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

            <button
              type="button"
              onClick={() => navigate("/admin/reports-complaints")}
              className="whitespace-nowrap rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600"
            >
              View All
            </button>
          </div>
        </div>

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
                    {/* Complaint ID */}
                    <td className="whitespace-nowrap px-4 py-3 text-xs font-medium text-slate-500">
                      #{complaint._id.slice(-6).toUpperCase()}
                    </td>

                    {/* Name */}
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-600">
                          <MessageSquareWarning size={17} />
                        </div>

                        <span className="text-sm font-semibold text-slate-800">
                          {complaint.jobSeekerName}
                        </span>
                      </div>
                    </td>

                    {/* Issue */}
                    <td className="px-4 py-3 text-sm text-slate-600">
                      {complaint.category}
                    </td>

                    {/* Status */}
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

                    {/* Action */}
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
                    No complaints found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="mt-4 text-xs text-slate-500">
          Showing {filteredComplaints.length} of {complaintList.length} complaints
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
              onClick={(e) => e.stopPropagation()}
              className="custom-popup-scrollbar w-full max-w-md max-h-[90vh] overflow-y-auto overscroll-contain space-y-4 rounded-2xl border border-stone-200 bg-white p-6 opacity-100 shadow-floating"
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

                {/* Job Seeker Information */}
                <div className="space-y-1 rounded-xl border border-stone-200 bg-cream p-3">
                  <div className="flex justify-between gap-3">
                    <span className="font-bold text-slate-400">
                      Job Seeker:
                    </span>

                    <span className="text-right font-bold text-slate-900">
                      {selectedComplaint.jobSeekerName}
                    </span>
                  </div>

                  <div className="flex justify-between gap-3">
                    <span className="shrink-0 font-bold text-slate-400">
                      Email:
                    </span>

                    <span className="truncate text-right font-bold text-brand-500">
                      {selectedComplaint.jobSeekerEmail}
                    </span>
                  </div>

                  <div className="flex justify-between gap-3">
                    <span className="font-bold text-slate-400">
                      Job Title:
                    </span>

                    <span className="text-right font-bold text-slate-900">
                      {selectedComplaint.jobTitle}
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

                {/* Supporting Evidence */}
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

                  <select
                    value={selectedStatus}
                    onChange={(e) => setSelectedStatus(e.target.value)}
                    disabled={saving}
                    className={fieldClass}
                  >
                    <option value="Pending">Pending</option>
                    <option value="Under Review">Under Review</option>
                    <option value="Resolved">Resolved</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </div>

                {/* Admin Note */}
                <div>
                  <label className="mb-1 block font-bold text-slate-700">
                    Admin Note (Optional)
                  </label>

                  <textarea
                    rows={3}
                    value={adminNote}
                    onChange={(e) => setAdminNote(e.target.value)}
                    disabled={saving}
                    placeholder="Write an internal note about this complaint..."
                    className={`${fieldClass} font-medium`}
                  />
                </div>

                {/* Error Message */}
                {modalError && (
                  <p className="rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-600">
                    {modalError}
                  </p>
                )}

                {/* Success Message */}
                {successMessage && (
                  <div
                    role="status"
                    className="flex items-start justify-between gap-3 rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-800"
                  >
                    <p>{successMessage}</p>

                    <button
                      type="button"
                      onClick={() => setSuccessMessage("")}
                      className="shrink-0 text-brand-600 transition hover:text-brand-800"
                      aria-label="Dismiss success message"
                    >
                      <X size={16} />
                    </button>
                  </div>
                )}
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
    </>
  );
}
