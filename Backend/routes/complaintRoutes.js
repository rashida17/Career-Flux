
import express from "express";
import { complaintUpload } from "../middleware/Upload.js";

import {
  submitComplaint,
  getEmployerComplaints,
  getAllComplaints,
  updateComplaintStatus,
} from "../controllers/complaintController.js";

import {
  protect,
  adminOnly,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Employer and Job Seeker: Submit complaint
router.post(
  "/",
  protect,
  complaintUpload,
  submitComplaint
);

// Employer and Job Seeker: Get their own complaints
router.get(
  "/my-complaints",
  protect,
  getEmployerComplaints
);

// Admin: Get all complaints
router.get(
  "/",
  protect,
  adminOnly,
  getAllComplaints
);

// Admin: Update complaint status
router.patch(
  "/:id/status",
  protect,
  adminOnly,
  updateComplaintStatus
);

export default router;
