import express from "express";
import { searchCandidates } from "../controllers/candidateController.js";
import { sendInvitation } from "../controllers/invitationController.js";
import Job from "../models/Job.js";
import { protect, employerOnly } from "../middleware/authMiddleware.js";
import Invitation from "../models/Invitation.js";

const router = express.Router();
router.use(protect, employerOnly);

router.get("/candidates", searchCandidates);
router.post("/invitations", sendInvitation);
router.get("/invitations", async (req, res) => {
  try {
    const invitations = await Invitation.find({ employer: req.user._id })
      .sort({ createdAt: -1 })
      .select("status createdAt deadline job")
      .populate("job", "title")
      .lean();
    res.json({ count: invitations.length, invitations });
  } catch (err) {
    console.error("Get Employer Invitations Error:", err);
    res.status(500).json({ message: "Unable to fetch invitations." });
  }
});

// feeds the "Select Open Job Listing" dropdown in the invite modal
router.get("/jobs/open", async (req, res) => {
  try {
    const jobs = await Job.find({
  employer: req.user._id,
  status: "open",
  deadline: { $gte: new Date() },
})
  .select("title")
  .lean();
    res.json(jobs);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to load jobs." });
  }
});

export default router;