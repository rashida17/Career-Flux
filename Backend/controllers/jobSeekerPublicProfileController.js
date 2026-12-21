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
    const phoneCode = profileDoc?.phone_code || "+92";
    let phoneNumber = profileDoc?.phone_number || "";
    if (phoneCode === "+92" && phoneNumber.startsWith("+92")) {
      phoneNumber = phoneNumber.replace(/^\+92/, "");
    }

    const profile = {
      userId: targetId,
      full_name: profileDoc?.full_name || user.name || "",
      email: user.email,
      photo: profileDoc?.photo || "",
      phone_code: phoneCode,
      phone_number: phoneNumber,
      location: profileDoc?.city || profileDoc?.location || "",
      city: profileDoc?.city || profileDoc?.location || "",
      country: profileDoc?.country || "Pakistan",
      target_role: profileDoc?.target_role || profileDoc?.target_job_title || "",
      headline:
        profileDoc?.target_role || profileDoc?.target_job_title || "",
      bio: profileDoc?.bio || "",
      is_fresher: Boolean(profileDoc?.is_fresher),
      experience: (profileDoc?.experience || []).map((entry) =>
        normalizePublicEntry(entry, "experience")
      ),
      education: (profileDoc?.education || []).map((entry) =>
        normalizePublicEntry(entry, "education")
      ),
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

function normalizePublicEntry(entry = {}, type) {
  const startDate =
    entry.startDate ||
    (/^\d{4}$/.test(String(entry.startYear || ""))
      ? `${entry.startYear}-01-01`
      : "");
  const endDate = entry.current
    ? ""
    : entry.endDate ||
      (/^\d{4}$/.test(String(entry.endYear || ""))
        ? `${entry.endYear}-12-31`
        : "");
  return {
    ...entry,
    startDate,
    endDate,
    startYear: startDate ? startDate.slice(0, 4) : entry.startYear || "",
    endYear: entry.current
      ? ""
      : endDate
        ? endDate.slice(0, 4)
        : entry.endYear || "",
    current: Boolean(entry.current),
    ...(type === "experience" ? { description: entry.description || "" } : {}),
  };
}