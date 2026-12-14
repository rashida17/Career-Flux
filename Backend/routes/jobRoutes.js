
import { Router } from "express";
import {
  createJob,
  getMyJobs,
  getOpenJobs,
  closeJob,
  updateJob,
} from "../controllers/jobController.js";

import {
  protect,
  employerOnly,
} from "../middleware/authMiddleware.js";

const router = Router();

// Publish job
router.post("/", protect, employerOnly, createJob);

// Get logged-in employer's jobs
router.get("/my-jobs", protect, employerOnly, getMyJobs);

// Manually close a job
router.patch("/:id/close", protect, employerOnly, closeJob);

// Edit an existing job
router.put("/:id", protect, employerOnly, updateJob);

// Get open jobs
router.get("/", getOpenJobs);

export default router;
