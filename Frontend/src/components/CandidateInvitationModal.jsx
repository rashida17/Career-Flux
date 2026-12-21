// Frontend/src/components/CandidateInvitationModal.jsx
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Send, X } from "lucide-react";
import { api } from "../api/client";

const DEFAULT_NOTE =
  "We reviewed your profile on CareerFlux and found a strong match with our team requirements. We invite you to apply!";

const isoDate = (offsetDays) =>
  new Date(Date.now() + offsetDays * 864e5).toISOString().slice(0, 10);

export default function CandidateInvitationModal({ candidate, onClose, onSend }) {
  const [jobs, setJobs] = useState([]);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [job, setJob] = useState("");
  const [deadline, setDeadline] = useState(() => isoDate(7));
  const [note, setNote] = useState(DEFAULT_NOTE);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  /* load this employer's open jobs */
  useEffect(() => {
    let active = true;
    api("/employer/jobs/open")
      .then((data) => {
        if (!active) return;
        const invited = new Set(candidate.invitedJobIds || []);
        const available = data.filter((openJob) => !invited.has(String(openJob._id)));
        setJobs(available);
        setJob(available[0]?._id || "");
      })
      .catch((e) => active && setError(e.message))
      .finally(() => active && setJobsLoading(false));
    return () => {
      active = false;
    };
  }, [candidate]);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  const handleSend = async () => {
    setError("");
    setSending(true);
    try {
      await onSend({ candidate, job, deadline, note });
    } catch (e) {
      setError(e.message || "Failed to send invitation.");
      setSending(false);
    }
  };

  const fieldClass =
    "w-full rounded-xl border border-stone-200 bg-cream px-3 py-2.5 text-xs font-semibold text-slate-800 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100";

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="invite-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md space-y-4 rounded-2xl border border-stone-200 bg-white p-6 opacity-100 shadow-floating"
      >
        <div className="flex items-start justify-between border-b border-stone-100 pb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
              <Send size={16} />
            </div>
            <div>
              <h3 id="invite-title" className="text-sm font-bold text-slate-900">
                Send Job Invitation
              </h3>
              <p className="text-[11px] text-slate-400">
                Direct candidate notification via platform &amp; email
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

        <div className="space-y-3 text-xs">
          <div className="space-y-1 rounded-xl border border-stone-200 bg-cream p-3">
            <div className="flex justify-between gap-3">
              <span className="font-bold text-slate-400">Candidate:</span>
              <span className="font-bold text-slate-900">{candidate.name}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="font-bold text-slate-400">Work Email:</span>
              <span className="truncate font-bold text-brand-500">{candidate.email}</span>
            </div>
          </div>

          <div>
            <label className="mb-1 block font-bold text-slate-700">Select Open Job Listing</label>
            <select
              value={job}
              onChange={(e) => setJob(e.target.value)}
              disabled={jobsLoading || jobs.length === 0}
              className={fieldClass}
            >
              {jobsLoading && <option>Loading jobs...</option>}
              {!jobsLoading && jobs.length === 0 && <option>No uninvited open jobs available.</option>}
              {jobs.map((j) => (
                <option key={j._id} value={j._id}>
                  {j.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block font-bold text-slate-700">Response Deadline Date</label>
            <input
              type="date"
              value={deadline}
              min={isoDate(1)}
              onChange={(e) => setDeadline(e.target.value)}
              className={fieldClass}
            />
          </div>

          <div>
            <label className="mb-1 block font-bold text-slate-700">Custom Invitation Note</label>
            <textarea
              rows={3}
              maxLength={1000}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className={`${fieldClass} font-medium`}
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-brand-200 bg-brand-50 px-3 py-2 font-bold text-brand-700"
            >
              {error}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-stone-100 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-stone-100 px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-stone-200"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSend}
            disabled={sending || !job || !deadline}
            className="flex items-center gap-2 rounded-xl bg-brand-500 px-5 py-2 text-xs font-bold text-white transition hover:bg-brand-600 disabled:opacity-50"
          >
            <Send size={13} />
            {sending ? "Sending..." : "Send Invitation"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}