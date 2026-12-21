
import mongoose from "mongoose";
import Counter from "./Counter.js";

const jobSchema = new mongoose.Schema(
  {
    jobId: {
      type: String,
      unique: true,
      sparse: true,
      immutable: true,
    },

    employer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    jobType: {
      type: String,
      enum: ["Full-time", "Part-time", "Internship"],
      required: true,
    },

    workMode: {
      type: String,
      enum: ["On-site", "Remote", "Hybrid"],
      required: true,
    },

    location: {
      type: String,
      required: function () {
        return this.workMode !== "Remote";
      },
      trim: true,
      default: "",
    },

    vacancies: {
      type: Number,
      required: true,
      min: 1,
    },

    experience: {
      type: String,
      required: true,
      enum: [
        "Fresh Graduate",
        "Entry Level (0-1 years)",
        "1-2 years",
        "2-4 years",
        "4-6 years",
        "6+ years",
      ],
    },

    qualification: {
      type: String,
      required: true,
      enum: [
        "Intermediate",
        "Bachelor's",
        "Master's",
        "MPhil",
        "PhD",
        "Any Qualification",
      ],
    },

    salary: {
      type: String,
      trim: true,
      default: "",
    },

    deadline: {
      type: Date,
      required: true,
    },

    skills: {
      type: [String],
      required: true,
      validate: {
        validator: (skills) =>
          Array.isArray(skills) && skills.length > 0,
        message: "At least one required skill must be added.",
      },
    },

    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 20,
    },

    status: {
      type: String,
      enum: ["draft", "open", "paused", "closed"],
      default: "open",
    },

    applicationCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Automatically generate a unique Job ID
jobSchema.pre("save", async function () {
  if (!this.isNew || this.jobId) return;

  const year = new Date().getFullYear();

  const counter = await Counter.findOneAndUpdate(
    { _id: `job-${year}` },
    { $inc: { seq: 1 } },
    {
      new: true,
      upsert: true,
      setDefaultsOnInsert: true,
    }
  );

  this.jobId = `JOB-${year}-${String(counter.seq).padStart(4, "0")}`;
});

const Job = mongoose.model("Job", jobSchema);

export default Job;
