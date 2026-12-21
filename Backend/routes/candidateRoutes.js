import express from "express";
import { searchCandidates } from "../controllers/candidateController.js";
import { sendInvitation } from "../controllers/invitationController.js";
import Job from "../models/Job.js";
import { protect, employerOnly } from "../middleware/authMiddleware.js";
import Invitation from "../models/Invitation.js";
import Application from "../models/Application.js";
import JobSeekerProfile from "../models/JobSeekerProfile.js";

const router = express.Router();
router.use(protect, employerOnly);

router.get("/candidates", searchCandidates);
router.post("/invitations", sendInvitation);
router.get("/invitations", async (req, res) => {
  try {
    const invitations = await Invitation.find({ employer: req.user._id })
      .sort({ createdAt: -1 })
      .select("status createdAt deadline job candidate")
      .populate("job", "title")
      .lean();

    const candidates = await JobSeekerProfile.find({
      _id: { $in: invitations.map((invitation) => invitation.candidate).filter(Boolean) },
    }).select("_id userId").lean();
    const candidateById = new Map(
      candidates.map((candidate) => [String(candidate._id), candidate]),
    );
    const applications = await Application.find({
      employer: req.user._id,
      job: { $in: invitations.map((invitation) => invitation.job?._id || invitation.job).filter(Boolean) },
    }).select("job jobSeeker").lean();
    const applicationKeys = new Set(
      applications.map((application) => `${String(application.job)}:${String(application.jobSeeker)}`),
    );
    const acceptedApplications = invitations.filter((invitation) => {
      if (String(invitation.status).toLowerCase() !== "accepted") return false;
      const candidate = candidateById.get(String(invitation.candidate));
      if (!candidate) return false;
      const jobId = String(invitation.job?._id || invitation.job);
      return applicationKeys.has(`${jobId}:${String(candidate.userId)}`);
    }).length;

    res.json({ count: invitations.length, acceptedApplications, invitations });
  } catch (err) {
    console.error("Get Employer Invitations Error:", err);
    res.status(500).json({ message: "Unable to fetch invitations." });
  }
});

// feeds the "Select Open Job Listing" dropdown in the invite modal
router.get("/jobs/open", async (req, res) => {
  try {
    const candidateId = req.query.candidateId;
    let appliedJobIds = [];

    if (candidateId) {
      const candidate = await JobSeekerProfile.findById(candidateId).select("userId").lean();
      if (candidate?.userId) {
        const applications = await Application.find({ jobSeeker: candidate.userId }).select("job").lean();
        appliedJobIds = applications.map((application) => String(application.job));
      }
    }

    const invitedJobIds = candidateId
      ? (
          await Invitation.find({ employer: req.user._id, candidate: candidateId }).select("job").lean()
        ).map((invitation) => String(invitation.job))
      : [];
    const excludedIds = new Set([...appliedJobIds, ...invitedJobIds]);
    const jobs = await Job.find({
      employer: req.user._id,
      status: "open",
      deadline: { $gte: new Date() },
    }).select("title").lean();

    res.json(jobs.filter((openJob) => !excludedIds.has(String(openJob._id))));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to load jobs." });
  }
});

export default router;