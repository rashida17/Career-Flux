// backend/models/JobSeekerProfile.js
import mongoose from "mongoose";

const educationSchema = new mongoose.Schema({
  institute: { type: String, required: true, trim: true },
  degree: { type: String, required: true, trim: true },
  startYear: { type: String, required: true, trim: true },
  endYear: { type: String, default: "" },
  current: { type: Boolean, default: false },
});

const experienceSchema = new mongoose.Schema({
  company: { type: String, default: "", trim: true },
  title: { type: String, default: "", trim: true },
  startYear: { type: String, default: "" },
  endYear: { type: String, default: "" },
  current: { type: Boolean, default: false },
});

const jobSeekerProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    full_name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone_number: { type: String, default: "", trim: true },
    location: { type: String, default: "", trim: true },
    target_job_title: { type: String, default: "Frontend Developer", trim: true },
    bio: { type: String, default: "", trim: true },
    photo: { type: String, default: "" },
    is_fresher: { type: Boolean, default: false },
    education: { type: [educationSchema], default: [] },
    experience: { type: [experienceSchema], default: [] },
    skills: [{ type: String, trim: true }],
    profileStrength: { type: Number, default: 40 },
  },
  { timestamps: true }
);

const JobSeekerProfile = mongoose.model(
  "JobSeekerProfile",
  jobSeekerProfileSchema
);

export default JobSeekerProfile;