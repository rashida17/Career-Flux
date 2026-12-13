
import { Router } from "express";

import {
  applyToJob,
  getMyApplications,
  getEmployerApplications,
  updateApplicationStatus,
} from "../controllers/applicationController.js";

import {
  protect,
  employerOnly,
} from "../middleware/authMiddleware.js";

const router = Router();

// Job Seeker routes
router.post("/", protect, applyToJob);
router.get("/my", protect, getMyApplications);

// Employer routes
router.get("/employer", protect, employerOnly, getEmployerApplications);
router.patch("/:id/status", protect, employerOnly, updateApplicationStatus);

export default router;
