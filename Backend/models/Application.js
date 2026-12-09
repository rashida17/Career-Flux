
import mongoose from "mongoose";

const applicationSchema = new mongoose.Schema(
  {
    // Job for which the candidate applied
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Job",
      required: true,
    },

    // Employer who owns the posted job
    employer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Job seeker who submitted the application
    jobSeeker: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Applicant details saved with the application
    name: {
      type: String,
      trim: true,
      default: "",
    },

    email: {
      type: String,
      lowercase: true,
      trim: true,
      default: "",
    },

    image: {
      type: String,
      default: "",
    },

    university: {
      type: String,
      trim: true,
      default: "",
    },

    experience: {
      type: String,
      trim: true,
      default: "Not specified",
    },

    salary: {
      type: String,
      trim: true,
      default: "Not specified",
    },

    // Application status controlled by employer
    status: {
      type: String,
      enum: ["New", "Shortlisted", "Accepted", "Rejected"],
      default: "New",
    },

    appliedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// One job seeker can apply only once to the same job
applicationSchema.index(
  { job: 1, jobSeeker: 1 },
  { unique: true }
);

// Efficient employer application filtering
applicationSchema.index({ employer: 1, appliedAt: -1 });

const Application = mongoose.model("Application", applicationSchema);

export default Application;
