import JobSeekerProfile from "../models/JobSeekerProfile.js";
import User from "../models/User.js";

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
      return res.status(404).json({ success: false, message: "User not found" });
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
    const profileObj = profile.toObject();
    profileObj.email = registeredEmail;

    return res.status(200).json({ success: true, profile: profileObj });
  } catch (error) {
    console.error("Error fetching job seeker profile:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// POST: Save or update job seeker profile while keeping the registered email immutable
export const updateJobSeekerProfile = async (req, res) => {
  try {
    const userId = req.user._id;

    // Fetch the registered email from the User model
    const user = await User.findById(userId).select("email");
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const registeredEmail = String(user.email || "").trim().toLowerCase();

    // Strip email and restricted identifiers from incoming request payload
    const {
      email,
      _id,
      userId: bodyUserId,
      createdAt,
      updatedAt,
      ...rawUpdateData
    } = req.body;

    const fullName = String(rawUpdateData.full_name || "").trim();
    if (fullName.length < 3) {
      return res.status(400).json({
        success: false,
        message: "Full name must be at least 3 characters.",
      });
    }

    const isFresher = Boolean(rawUpdateData.is_fresher);
    const experience = isFresher
      ? []
      : (Array.isArray(rawUpdateData.experience) ? rawUpdateData.experience : []).map(
          (exp) => ({
            company: String(exp.company || "").trim(),
            title: String(exp.title || "").trim(),
            startYear: String(exp.startYear || "").trim(),
            endYear: exp.current ? "" : String(exp.endYear || "").trim(),
            current: Boolean(exp.current),
          })
        );

    const education = (
      Array.isArray(rawUpdateData.education) ? rawUpdateData.education : []
    ).map((edu) => ({
      institute: String(edu.institute || "").trim(),
      degree: String(edu.degree || "").trim(),
      startYear: String(edu.startYear || "").trim(),
      endYear: edu.current ? "" : String(edu.endYear || "").trim(),
      current: Boolean(edu.current),
    }));

    const safeUpdateData = {
      ...rawUpdateData,
      userId,
      full_name: fullName,
      email: registeredEmail, // Force-assign immutable registered email from User model
      phone_number: String(rawUpdateData.phone_number || "").trim(),
      location: String(rawUpdateData.location || "").trim(),
      bio: String(rawUpdateData.bio || "").trim(),
      photo: typeof rawUpdateData.photo === "string" ? rawUpdateData.photo : "",
      is_fresher: isFresher,
      education,
      experience,
    };

    safeUpdateData.profileStrength = calculateProfileStrength(safeUpdateData);

    // Upsert profile document in MongoDB
    const profile = await JobSeekerProfile.findOneAndUpdate(
      { userId },
      { $set: safeUpdateData },
      { new: true, upsert: true, runValidators: true }
    );

    const profileObj = profile.toObject();
    profileObj.email = registeredEmail;

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      profile: profileObj,
    });
  } catch (error) {
    console.error("Error updating job seeker profile:", error);
    return res
      .status(500)
      .json({ success: false, message: error.message || "Server error" });
  }
};