
import mongoose from "mongoose";

const complaintSchema = new mongoose.Schema(
  {
    // User who submitted the complaint
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    submittedByRole: {
      type: String,
      enum: ["employer", "jobseeker"],
      required: true,
    },

    // Job Seeker details (used when an employer reports a job seeker)
    jobSeekerName: {
      type: String,
      default: "",
      trim: true,
    },

    jobSeekerEmail: {
      type: String,
      default: "",
      lowercase: true,
      trim: true,
    },

    // Company details snapshot (used when a job seeker reports a company)
    companyName: {
      type: String,
      default: "",
      trim: true,
    },

    companyEmail: {
      type: String,
      default: "",
      lowercase: true,
      trim: true,
    },

    // Related Job reference
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Job",
      default: null,
    },

    // Job ID snapshot
    jobId: {
      type: String,
      default: "",
      trim: true,
    },

    // Related job title snapshot
    jobTitle: {
      type: String,
      required: true,
      trim: true,
    },

    // Complaint category for both roles
    category: {
      type: String,
      required: true,
      enum: [
        // Employer complaints
        "Fake or Misleading Information",
        "Fraudulent Documents",
        "Unprofessional Behaviour",
        "Harassment or Misconduct",
        "Repeated No-Shows",
        "Spam or Fake Applications",

        // Job Seeker complaints
        "Fake or Scam Job Posting",
        "Misleading Job Description or Salary",
        "Fraudulent Company Information",
        "Discrimination or Unfair Treatment",
        "Fee or Payment Demand",
        "No Response After Interview",

        "Other",
      ],
    },

    // Complaint details
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 20,
      maxlength: 1000,
    },

    // Optional Cloudinary evidence
    evidence: {
      fileName: {
        type: String,
        default: null,
      },
      filePath: {
        type: String,
        default: null,
      },
      mimeType: {
        type: String,
        default: null,
      },
      size: {
        type: Number,
        default: null,
      },
    },

    // Admin review status
    status: {
      type: String,
      enum: ["Pending", "Under Review", "Resolved", "Rejected"],
      default: "Pending",
    },

    adminNote: {
      type: String,
      default: "",
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

const Complaint = mongoose.model("Complaint", complaintSchema);

export default Complaint;
