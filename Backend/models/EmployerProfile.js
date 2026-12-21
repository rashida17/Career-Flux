import mongoose from "mongoose";

const employerProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true},
    fullName: { type: String, required: true, trim: true, maxlength: 100 },
    jobTitle: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, trim: true, lowercase: true },
    country: { type: String, trim: true, default: "" },
    city: { type: String, trim: true, default: "" },
    phoneCode: { type: String, trim: true, default: "+92" },
    phone: { type: String, required: true, trim: true },
    photo: { type: String, default: "" }, // optional Cloudinary URL
  },
  { timestamps: true }
);

export default mongoose.model("EmployerProfile", employerProfileSchema);