
import mongoose from "mongoose";
import Complaint from "../models/Complaint.js";
import Job from "../models/Job.js";
import CompanyProfile from "../models/CompanyProfile.js";
import JobSeekerProfile from "../models/JobSeekerProfile.js";
import EmployerProfile from "../models/EmployerProfile.js";

const EMPLOYER_CATEGORIES = [
  "Fake or Misleading Information",
  "Fraudulent Documents",
  "Unprofessional Behaviour",
  "Harassment or Misconduct",
  "Repeated No-Shows",
  "Spam or Fake Applications",
  "Other",
];

const JOBSEEKER_CATEGORIES = [
  "Fake or Scam Job Posting",
  "Misleading Job Description or Salary",
  "Fraudulent Company Information",
  "Unprofessional Behaviour",
  "Harassment or Misconduct",
  "Discrimination or Unfair Treatment",
  "Fee or Payment Demand",
  "No Response After Interview",
  "Other",
];

// Add submitter profile information to a complaint
const addSubmitterDetails = async (complaint) => {
  const complaintData = complaint.toObject
    ? complaint.toObject()
    : complaint;

  const user = complaintData.submittedBy;

  if (!user) {
    complaintData.submitter = {
      name: "Unknown User",
      email: "",
      role: complaintData.submittedByRole || "",
      photo: "",
      companyId: null,
      isCompanyProfile: false,
    };

    return complaintData;
  }

  let submitter = {
    name: user.name || "Unknown User",
    email: user.email || "",
    role: user.role || complaintData.submittedByRole || "",
    photo: "",
    companyId: null,
    isCompanyProfile: false,
  };

  if (user.role === "jobseeker") {
    const profile = await JobSeekerProfile.findOne({
      userId: user._id,
    }).select("photo full_name");

    submitter = {
      ...submitter,
      name:
        profile?.full_name ||
        user.name ||
        "Unknown User",
      photo: profile?.photo || "",
    };
  } else if (user.role === "employer") {
    const [employerProfile, companyProfile] =
      await Promise.all([
        EmployerProfile.findOne({
          user: user._id,
        }).select("photo fullName"),

        CompanyProfile.findOne({
          user: user._id,
        }).select("_id companyName logo"),
      ]);

    if (companyProfile) {
      // Employer has a Company Profile
      submitter = {
        ...submitter,
        name:
          companyProfile.companyName ||
          employerProfile?.fullName ||
          user.name ||
          "Unknown User",
        photo:
          companyProfile.logo ||
          employerProfile?.photo ||
          "",
        companyId: companyProfile._id,
        isCompanyProfile: true,
      };
    } else {
      // Employer does not have a Company Profile
      submitter = {
        ...submitter,
        name:
          employerProfile?.fullName ||
          user.name ||
          "Unknown User",
        photo: employerProfile?.photo || "",
        companyId: null,
        isCompanyProfile: false,
      };
    }
  }

  complaintData.submitter = submitter;

  return complaintData;
};

// 1. Submit complaint (Employer or Job Seeker)
export const submitComplaint = async (req, res, next) => {
  try {
    const {
      job,
      jobId,
      jobSeekerName,
      jobSeekerEmail,
      category,
      description,
    } = req.body;

    const userRole = req.user.role;

    if (!["employer", "jobseeker"].includes(userRole)) {
      return res.status(403).json({
        message: "Only employers and job seekers can submit complaints.",
      });
    }

    // Validate common required fields
    if (
      (!job && !jobId?.trim()) ||
      !category ||
      !description?.trim()
    ) {
      return res.status(400).json({
        message: "All required fields must be provided.",
      });
    }

    if (
      description.trim().length < 20 ||
      description.trim().length > 1000
    ) {
      return res.status(400).json({
        message: "Description must be between 20 and 1000 characters.",
      });
    }

    // Validate category according to user role
    const allowedCategories =
      userRole === "employer"
        ? EMPLOYER_CATEGORIES
        : JOBSEEKER_CATEGORIES;

    if (!allowedCategories.includes(category)) {
      return res.status(400).json({
        message: "Invalid complaint category for your account.",
      });
    }

    // Find actual job from database
    const jobReference =
      typeof job === "object" && job !== null
        ? job._id
        : job;

    let jobQuery = null;

    if (
      jobReference &&
      mongoose.isValidObjectId(jobReference)
    ) {
      jobQuery = { _id: jobReference };
    } else if (jobId?.trim()) {
      jobQuery = { jobId: jobId.trim() };
    }

    if (!jobQuery) {
      return res.status(400).json({
        message: "A valid Job ID or job reference is required.",
      });
    }

    const selectedJob = await Job.findOne(jobQuery).populate(
      "employer",
      "name email"
    );

    if (!selectedJob) {
      return res.status(404).json({
        message: "Selected job not found.",
      });
    }

    if (!selectedJob.jobId) {
      return res.status(400).json({
        message: "This job does not have a Job ID assigned.",
      });
    }

    if (!selectedJob.employer) {
      return res.status(400).json({
        message: "Company information for this job is unavailable.",
      });
    }

    // Employer can only report a job seeker against their own job
    if (
      userRole === "employer" &&
      selectedJob.employer._id.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        message: "You can only report a job seeker against your own job.",
      });
    }

    // Fetch actual company information
    const company = await CompanyProfile.findOne({
      user: selectedJob.employer._id,
    }).select("companyName");

    const actualCompanyName =
      company?.companyName ||
      selectedJob.employer.name ||
      "";

    const actualCompanyEmail =
      selectedJob.employer.email || "";

    let complaintData = {
      submittedBy: req.user._id,
      submittedByRole: userRole,

      job: selectedJob._id,
      jobId: selectedJob.jobId,
      jobTitle: selectedJob.title,

      category,
      description: description.trim(),

      evidence: req.file
        ? {
            fileName: req.file.originalname,
            filePath: req.file.cloudUrl,
            mimeType: req.file.mimetype,
            size: req.file.size,
          }
        : undefined,
    };

    if (userRole === "employer") {
      // Employer reports a job seeker
      if (
        !jobSeekerName?.trim() ||
        !jobSeekerEmail?.trim()
      ) {
        return res.status(400).json({
          message: "Job seeker name and email are required.",
        });
      }

      complaintData.jobSeekerName = jobSeekerName.trim();
      complaintData.jobSeekerEmail =
        jobSeekerEmail.trim().toLowerCase();
    }

    if (userRole === "jobseeker") {
      // Job Seeker reports an employer/company
      complaintData.companyName = actualCompanyName;
      complaintData.companyEmail = actualCompanyEmail;
    }

    const complaint = await Complaint.create(complaintData);

    return res.status(201).json({
      message: "Complaint submitted successfully!",
      complaint,
    });
  } catch (error) {
    next(error);
  }
};

// 2. Get complaints submitted by the logged-in user
// Works for both Employer and Job Seeker
export const getEmployerComplaints = async (req, res, next) => {
  try {
    const complaints = await Complaint.find({
      submittedBy: req.user._id,
    })
      .populate("job", "jobId title")
      .sort({ createdAt: -1 });

    return res.status(200).json({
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
      .populate("submittedBy", "name email role")
      .populate("job", "jobId title employer")
      .sort({ createdAt: -1 });

    const updatedComplaints = await Promise.all(
      complaints.map((complaint) =>
        addSubmitterDetails(complaint)
      )
    );

    return res.status(200).json({
      count: updatedComplaints.length,
      complaints: updatedComplaints,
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
    )
      .populate("submittedBy", "name email role")
      .populate("job", "jobId title employer");

    if (!complaint) {
      return res.status(404).json({
        message: "Complaint not found.",
      });
    }

    const updatedComplaint =
      await addSubmitterDetails(complaint);

    return res.status(200).json({
      message: "Complaint status updated successfully.",
      complaint: updatedComplaint,
    });
  } catch (error) {
    next(error);
  }
};
