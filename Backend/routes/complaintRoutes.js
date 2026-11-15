
import express from "express";
import upload from "../middleware/uploadMiddleware.js";
import {
  submitComplaint,
  getEmployerComplaints,
  getAllComplaints,
  updateComplaintStatus,
} from "../controllers/complaintController.js";

import {
  protect,
  employerOnly,
  adminOnly,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Employer routes
router.post(
  "/",
  protect,
  employerOnly,
  upload.single("evidence"),
  submitComplaint
);

router.get(
  "/my-complaints",
  protect,
  employerOnly,
  getEmployerComplaints
);

// Admin routes
router.get(
  "/",
  protect,
  adminOnly,
  getAllComplaints
);

router.patch(
  "/:id/status",
  protect,
  adminOnly,
  updateComplaintStatus
);

export default router;
