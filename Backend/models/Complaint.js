
import mongoose from "mongoose";

const complaintSchema = new mongoose.Schema(
  {
    // Employer who submitted the complaint
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Job Seeker details
    jobSeekerName: {
      type: String,
      required: true,
      trim: true,
    },

    jobSeekerEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },

    // Related job
    jobTitle: {
      type: String,
      required: true,
      trim: true,
    },

    // Complaint category
    category: {
      type: String,
      required: true,
      enum: [
        "Fake or Misleading Information",
        "Fraudulent Documents",
        "Unprofessional Behaviour",
        "Harassment or Misconduct",
        "Repeated No-Shows",
        "Spam or Fake Applications",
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

    // Optional supporting evidence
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
