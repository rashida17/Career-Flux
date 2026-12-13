
import Complaint from "../models/Complaint.js";

// 1. Submit a new complaint (Employer)
export const submitComplaint = async (req, res, next) => {
  try {
    const {
      jobSeekerName,
      jobSeekerEmail,
      jobTitle,
      category,
      description,
    } = req.body;

    // Required field validation
    if (
      !jobSeekerName?.trim() ||
      !jobSeekerEmail?.trim() ||
      !jobTitle?.trim() ||
      !category ||
      !description?.trim()
    ) {
      return res.status(400).json({
        message: "All required fields must be provided.",
      });
    }

    if (description.trim().length < 20 || description.trim().length > 1000) {
      return res.status(400).json({
        message: "Description must be between 20 and 1000 characters.",
      });
    }

    const complaint = await Complaint.create({
      submittedBy: req.user._id,
      jobSeekerName,
      jobSeekerEmail,
      jobTitle,
      category,
      description,

      // Optional evidence uploaded to Cloudinary
      evidence: req.file
        ? {
            fileName: req.file.originalname,
            filePath: req.file.cloudUrl,
            mimeType: req.file.mimetype,
            size: req.file.size,
          }
        : undefined,
    });

    res.status(201).json({
      message: "Complaint submitted successfully!",
      complaint,
    });
  } catch (error) {
    next(error);
  }
};

// 2. Get complaints submitted by logged-in employer
export const getEmployerComplaints = async (req, res, next) => {
  try {
    const complaints = await Complaint.find({
      submittedBy: req.user._id,
    }).sort({ createdAt: -1 });

    res.status(200).json({
      count: complaints.length,
      complaints,
    });
  } catch (error) {
    next(error);
  }
};

// 3. Admin: Get all complaints
export const getAllComplaints = async (req, res, next) => {
  try {
    const complaints = await Complaint.find()
      .populate("submittedBy", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      count: complaints.length,
      complaints,
    });
  } catch (error) {
    next(error);
  }
};

// 4. Admin: Update complaint status
export const updateComplaintStatus = async (req, res, next) => {
  try {
    const { status, adminNote } = req.body;

    const allowedStatuses = [
      "Pending",
      "Under Review",
      "Resolved",
      "Rejected",
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid complaint status.",
      });
    }

    const complaint = await Complaint.findByIdAndUpdate(
      req.params.id,
      {
        status,
        ...(adminNote !== undefined && { adminNote }),
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!complaint) {
      return res.status(404).json({
        message: "Complaint not found.",
      });
    }

    res.status(200).json({
      message: "Complaint status updated successfully.",
      complaint,
    });
  } catch (error) {
    next(error);
  }
};
