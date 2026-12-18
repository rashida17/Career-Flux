import JobSeekerProfile from "../models/JobSeekerProfile.js";
import User from "../models/User.js";
import Invitation from "../models/Invitation.js";

const normalizeLegacyEntry = (entry = {}, type) => {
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
};

const shapeJobSeekerProfile = (profile, registeredEmail) => {
  const profileObj = profile.toObject();
  if (
    profileObj.phone_code === "+92" &&
    String(profileObj.phone_number || "").startsWith("+92")
  ) {
    profileObj.phone_number = profileObj.phone_number.replace(/^\+92/, "");
  }
  const city = profileObj.city || profileObj.location || "";
  return {
    ...profileObj,
    email: registeredEmail,
    phone_code: profileObj.phone_code || "+92",
    country: profileObj.country || "Pakistan",
    city,
    location: city,
    address: profileObj.address || "",
    target_role: profileObj.target_role || profileObj.target_job_title || "",
    education: (profileObj.education || []).map((entry) =>
      normalizeLegacyEntry(entry, "education")
    ),
    experience: (profileObj.experience || []).map((entry) =>
      normalizeLegacyEntry(entry, "experience")
    ),
  };
};

function calculateProfileStrength(data) {
  let strength = 40;
  if (String(data.full_name || "").trim()) strength += 10;
  if (String(data.phone_number || "").trim()) strength += 10;
  if (String(data.location || "").trim()) strength += 10;
  if (String(data.bio || "").trim()) strength += 15;
  if (String(data.photo || "").trim()) strength += 5;
  if (Array.isArray(data.education) && data.education.length > 0) strength += 10;
  if (
    Boolean(data.is_fresher) ||
    (Array.isArray(data.experience) && data.experience.length > 0)
  ) {
    strength += 10;
  }
  return Math.min(strength, 100);
}

// GET: Fetch job seeker profile along with the registered email from the User model
export const getJobSeekerProfile = async (req, res) => {
  try {
    const userId = req.user._id;

    // Retrieve the authenticated user's registered email and name from the User collection
    const user = await User.findById(userId).select("email name");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const registeredEmail = String(user.email || "").trim().toLowerCase();
    let profile = await JobSeekerProfile.findOne({ userId });

    // Create a default profile if one does not exist yet
    if (!profile) {
      profile = await JobSeekerProfile.create({
        userId,
        full_name: String(user.name || "").trim() || "Job Seeker",
        email: registeredEmail,
        profileStrength: 40,
      });
    } else if (profile.email !== registeredEmail) {
      // Sync profile email with the User model if there is any discrepancy
      profile.email = registeredEmail;
      await profile.save();
    }

    // Always enforce the registered email from the User model in the response
    return res.status(200).json({
      profile: shapeJobSeekerProfile(profile, registeredEmail),
    });
  } catch (error) {
    console.error("Error fetching job seeker profile:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

export const getJobSeekerInvitations = async (req, res) => {
  try {
    const profile = await JobSeekerProfile.findOne({ userId: req.user._id }).select("_id");
    if (!profile) {
      return res.status(200).json({ success: true, count: 0, invitations: [] });
    }

    const invitations = await Invitation.find({ candidate: profile._id })
      .populate("employer", "name")
      .populate("job", "title location workMode jobType")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: invitations.length,
      invitations,
    });
  } catch (error) {
    console.error("Error fetching job seeker invitations:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load invitations.",
    });
  }
};

// POST: Save or update job seeker profile while keeping the registered email immutable
export const updateJobSeekerProfile = async (req, res) => {
  try {
    const userId = req.user._id;

    // Fetch the registered email from the User model
    const user = await User.findById(userId).select("email");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const registeredEmail = String(user.email || "").trim().toLowerCase();

    const profileData = req.jobSeekerProfileData;
    const safeUpdateData = {
      ...profileData,
      userId,
      email: registeredEmail,
      target_job_title: profileData.target_role,
    };

    safeUpdateData.profileStrength = calculateProfileStrength(safeUpdateData);

    // Upsert profile document in MongoDB
    const profile = await JobSeekerProfile.findOneAndUpdate(
      { userId },
      { $set: safeUpdateData },
      { new: true, upsert: true, runValidators: true }
    );

    return res.status(200).json({
      profile: shapeJobSeekerProfile(profile, registeredEmail),
    });
  } catch (error) {
    console.error("Error updating job seeker profile:", error);
    return res.status(500).json({ message: "Server error" });
  }
};