
import Application from "../models/Application.js";

// ==========================================
// GET ALL APPLICATIONS FOR LOGGED-IN EMPLOYER
// ==========================================

export async function getEmployerApplications(req, res) {
  try {
    const applications = await Application.find({
      employer: req.user._id,
    })
      .populate("job", "title")
      .populate("jobSeeker", "name email")
      .sort({ appliedAt: -1 });

    const formattedApplications = applications.map((application) => ({
      id: application._id.toString(),

      name:
        application.name ||
        application.jobSeeker?.name ||
        "Unknown Applicant",

      email:
        application.email ||
        application.jobSeeker?.email ||
        "",

      image: application.image || "",

      university: application.university || "Not specified",

      experience: application.experience || "Not specified",

      salary: application.salary || "Not specified",

      job: application.job?.title || "Job no longer available",

      status: application.status,

      appliedOn: application.appliedAt
        ? new Date(application.appliedAt).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "long",
            year: "numeric",
          })
        : "",

      appliedAt: application.appliedAt,
    }));

    return res.status(200).json({
      success: true,
      count: formattedApplications.length,
      applications: formattedApplications,
    });
  } catch (error) {
    console.error("Get Employer Applications Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch applications.",
    });
  }
}

// ==========================================
// UPDATE APPLICATION STATUS
// ==========================================

export async function updateApplicationStatus(req, res) {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const allowedStatuses = [
      "New",
      "Shortlisted",
      "Accepted",
      "Rejected",
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid application status.",
      });
    }

    // Employer can only update applications
    // belonging to their own posted jobs
    const application = await Application.findOneAndUpdate(
      {
        _id: id,
        employer: req.user._id,
      },
      {
        $set: { status },
      },
      {
        new: true,
        runValidators: true,
      }
    )
      .populate("job", "title")
      .populate("jobSeeker", "name email");

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found or access denied.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Application status updated successfully.",
      application: {
        id: application._id.toString(),
        name:
          application.name ||
          application.jobSeeker?.name ||
          "Unknown Applicant",
        email:
          application.email ||
          application.jobSeeker?.email ||
          "",
        image: application.image || "",
        university: application.university || "Not specified",
        experience: application.experience || "Not specified",
        salary: application.salary || "Not specified",
        job: application.job?.title || "Job no longer available",
        status: application.status,
        appliedAt: application.appliedAt,
      },
    });
  } catch (error) {
    console.error("Update Application Status Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update application status.",
    });
  }
}
