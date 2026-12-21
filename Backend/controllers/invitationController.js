import mongoose from "mongoose";
import JobSeekerProfile from "../models/JobSeekerProfile.js";
import Invitation from "../models/Invitation.js";
import Job from "../models/Job.js";
import CompanyProfile from "../models/CompanyProfile.js";
import sendEmail from "../utils/sendEmail.js";

const escapeHtml = (s = "") =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export const sendInvitation = async (req, res) => {
  try {
    const { candidateId, jobId, deadline, note = "" } = req.body;

    if (!mongoose.isValidObjectId(candidateId) || !mongoose.isValidObjectId(jobId)) {
      return res.status(400).json({ message: "Invalid candidate or job." });
    }

    const deadlineDate = new Date(deadline);
    if (isNaN(deadlineDate) || deadlineDate <= new Date()) {
      return res.status(400).json({ message: "Deadline must be a future date." });
    }

    const [candidate, job, company] = await Promise.all([
      JobSeekerProfile.findOne({ _id: candidateId, "education.0": { $exists: true } }),
      Job.findOne({ _id: jobId, employer: req.user._id }), // must be the employer's own job
      CompanyProfile.findOne({ user: req.user._id }),
    ]);
    if (!candidate) return res.status(404).json({ message: "Candidate not found." });
    if (!job) return res.status(404).json({ message: "Job not found." });

    const existing = await Invitation.exists({
      employer: req.user._id,
      candidate: candidate._id,
      job: job._id,
    });
    if (existing) {
      return res.status(409).json({
        message: "This candidate has already been invited for this job.",
      });
    }

    let invitation;
    try {
      invitation = await Invitation.create({
        employer: req.user._id,
        candidate: candidate._id,
        job: job._id,
        note: String(note).slice(0, 1000),
        deadline: deadlineDate,
      });
    } catch (err) {
      if (err.code === 11000) {
        return res.status(409).json({ message: "A pending invitation already exists for this job." });
      }
      throw err;
    }

    const deadlineText = deadlineDate.toDateString();
const appUrl = process.env.CLIENT_URL || "http://localhost:5173";
const companyName = company?.companyName || req.user.name || "CareerFlux Employer";
const jobUrl = `${appUrl}/jobseekerdashboard/jobs?job=${encodeURIComponent(job._id.toString())}`;
const safeNote = escapeHtml(note).replace(/\n/g, "<br>");

try {
  const info = await sendEmail({
    to: candidate.email,
    replyTo: req.user.email,
    subject: `${companyName} invited you to apply for ${job.title}`,
    text: `Hi ${candidate.full_name},

A hiring team at ${companyName} has invited you to apply for the position of ${job.title}.

${note}

Position: ${job.title}
Company: ${companyName}
Please respond by: ${deadlineText}

Open the job details and apply:
${jobUrl}

You received this email because you have a job seeker profile on CareerFlux.
If you are not interested, you can simply ignore this message.`,
    html: `
<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#1e293b;line-height:1.6">
  <h2 style="margin:0 0 12px;color:#c2410c">CareerFlux</h2>
  <p>Hi ${escapeHtml(candidate.full_name)},</p>
  <p>A hiring team at <b>${escapeHtml(companyName)}</b> has invited you to apply for the position of
     <b>${escapeHtml(job.title)}</b>.</p>
  <p style="background:#f8fafc;border-left:3px solid #c2410c;padding:10px 14px;margin:16px 0">
    ${safeNote}
  </p>
  <p><b>Company:</b> ${escapeHtml(companyName)}<br>
     <b>Position:</b> ${escapeHtml(job.title)}<br>
     <b>Please respond by:</b> ${escapeHtml(deadlineText)}</p>
  <p style="margin:24px 0">
    <a href="${jobUrl}"
       style="background:#c2410c;color:#ffffff;padding:11px 22px;border-radius:8px;text-decoration:none;font-weight:bold">
      View invitation
    </a>
  </p>
  <hr style="border:none;border-top:1px solid #e2e8f0;margin:24px 0">
  <p style="font-size:12px;color:#64748b">
    You received this email because you have a job seeker profile on CareerFlux.
    If you are not interested, you can ignore this message.
  </p>
</div>`,
  });

  console.log("Invitation mail:", {
    to: candidate.email,
    accepted: info.accepted,
    rejected: info.rejected,
  });
} catch (mailErr) {
  console.error("Invitation email failed:", mailErr);
  await invitation.deleteOne();
  return res.status(502).json({ message: "Could not send the email. Please try again." });
}

    res.status(201).json({ invitation, email: candidate.email });
  } catch (err) {
    console.error("sendInvitation error:", err);
    res.status(500).json({ message: "Failed to send invitation." });
  }
};