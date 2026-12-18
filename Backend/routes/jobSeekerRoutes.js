// backend/routes/jobSeekerRoutes.js
import express from "express";
import {
  getJobSeekerProfile,
  updateJobSeekerProfile,
  getJobSeekerInvitations,
} from "../controllers/jobSeekerController.js";
import { protect } from "../middleware/authMiddleware.js"; // Match your actual filename (e.g. auth.js)
import validateJobSeekerProfile from "../middleware/validateJobSeekerProfile.js";

const router = express.Router();

router.get("/profile", protect, getJobSeekerProfile);
router.post("/profile", protect, validateJobSeekerProfile, updateJobSeekerProfile);
router.get("/invitations", protect, getJobSeekerInvitations);

export default router;