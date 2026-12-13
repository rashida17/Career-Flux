import mongoose from "mongoose";
import JobSeekerProfile from "../models/JobSeekerProfile.js";
import JobSeekerSkill from "../models/JobSeekerSkill.js";
import User from "../models/User.js";

export const getJobSeekerPublicProfile = async (req, res) => {
  try {
    const { seekerId } = req.params;
    const targetId = seekerId === "me" ? req.user._id : seekerId;

    if (!mongoose.Types.ObjectId.isValid(targetId)) {
      return res.status(400).json({ message: "Invalid job seeker ID" });
    }

    const user = await User.findById(targetId).select("email name").lean();
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const [profileDoc, skillDocs] = await Promise.all([
      JobSeekerProfile.findOne({ userId: targetId }).lean(),
      JobSeekerSkill.find({ userId: targetId }).sort({ createdAt: 1 }).lean(),
    ]);

    const profile = {
      userId: targetId,
      full_name: profileDoc?.full_name || user.name || "",
      email: user.email,
      photo: profileDoc?.photo || "",
      location: profileDoc?.location || "",
      headline: profileDoc?.target_job_title || "",
      bio: profileDoc?.bio || "",
      is_fresher: Boolean(profileDoc?.is_fresher),
      experience: profileDoc?.experience || [],
      education: profileDoc?.education || [],
      skills: skillDocs.map((s) => ({
        _id: s._id,
        skill_name: s.skill_name,
        proficiency_level: s.proficiency_level,
        evidence: s.evidence || [],
      })),
    };

    res.status(200).json({ success: true, profile });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};