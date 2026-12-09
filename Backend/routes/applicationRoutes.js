
import { Router } from "express";

import {
  getEmployerApplications,
  updateApplicationStatus,
} from "../controllers/applicationController.js";

import {
  protect,
  employerOnly,
} from "../middleware/authMiddleware.js";

const router = Router();

// Get all applications received on employer's posted jobs
router.get(
  "/employer",
  protect,
  employerOnly,
  getEmployerApplications
);

// Update application status
router.patch(
  "/:id/status",
  protect,
  employerOnly,
  updateApplicationStatus
);

export default router;
