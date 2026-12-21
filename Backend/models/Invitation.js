import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    employer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true},
    candidate: { type: mongoose.Schema.Types.ObjectId, ref: "JobSeekerProfile", required: true},
    job: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true },
    note: { type: String, default: "", maxlength: 1000 },
    deadline: { type: Date, required: true },
    status: {
      type: String,
      enum: ["pending", "accepted", "declined", "expired"],
      default: "pending",
    },
  },
  { timestamps: true }
);

// An employer can invite a candidate only once for a given job.
schema.index(
  { employer: 1, candidate: 1, job: 1 },
  { unique: true }
);

export default mongoose.model("Invitation", schema);