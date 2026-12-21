
import Application from "../models/Application.js";
import Job from "../models/Job.js";
import JobSeekerProfile from "../models/JobSeekerProfile.js";
import CompanyProfile from "../models/CompanyProfile.js";
import User from "../models/User.js";
import Invitation from "../models/Invitation.js";

// ==========================================
// HELPERS
// ==========================================

const getFileUrl = (file) => {
  if (!file) return "";

  if (typeof file === "string") {
    return file.trim();
  }

  if (typeof file === "object") {
    return (
      file.secure_url ||
      file.url ||
      file.cloudUrl ||
      file.path ||
      ""
    );
  }

  return "";
};

const getCompanyDetails = (profile, employer) => {
  const companyName =
    profile?.companyName ||
    profile?.name ||
    employer?.name ||
    "Company";

  const companyLogo = getFileUrl(
    profile?.logo ||
    profile?.logoUrl ||
    profile?.companyLogo ||
    ""
  );

  return {
    company_name: companyName,
    companyName,
    name: companyName,
    logo: companyLogo,
    logoUrl: companyLogo,
    industry: profile?.industry || "",
    location: profile?.location || "",
    website: profile?.website || "",
    employer_id: employer?._id?.toString() || "",
  };
};

// Get latest applicant information from profile
const getApplicantDetails = (application, profile, user) => {
  const experienceText = profile
    ? profile.is_fresher
      ? "Fresher"
      : profile.experience?.length > 0
        ? profile.experience
            .map((exp) => {
              const title = exp.title || "";
              const company = exp.company || "";
              const description = exp.description || "";

              const position =
                title && company ? `${title} at ${company}` : title || company;
              return description
                ? `${position}${position ? ": " : ""}${description}`
                : position;
            })
            .filter(Boolean)
            .join(", ") || "Not specified"
        : "Not specified"
    : application.experience || "Not specified";

  return {
    name:
      profile?.full_name?.trim() ||
      user?.name?.trim() ||
      application.name?.trim() ||
      "Unknown Applicant",

    email:
      profile?.email ||
      user?.email ||
      application.email ||
      "",

    image: getFileUrl(
      profile?.photo || application.image || ""
    ),

    qualification:
      profile?.education?.[0]?.degree || "Not specified",

    experience: experienceText,
    city: profile?.city || profile?.location || "",
    country: profile?.country || "Pakistan",
    target_role: profile?.target_role || profile?.target_job_title || "",

    salary: application.salary || "Not specified",
  };
};

// ==========================================
// APPLY TO JOB (JOB SEEKER)
// ==========================================

export async function applyToJob(req, res) {
  try {
    const { jobId } = req.body;
    const userId = req.user._id;

    if (req.user.role !== "jobseeker") {
      return res.status(403).json({
        success: false,
        message: "Only job seekers can apply for jobs.",
      });
    }

    if (!jobId) {
      return res.status(400).json({
        success: false,
        message: "Job ID is required.",
      });
    }

    const job = await Job.findById(jobId);

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "This job is no longer available.",
      });
    }

    // Check deadline using Pakistan's calendar date.
    const deadlineDate = new Date(job.deadline)
      .toISOString()
      .slice(0, 10);

    const todayInPakistan = new Date()
      .toLocaleDateString("en-CA", {
        timeZone: "Asia/Karachi",
      });

    if (todayInPakistan > deadlineDate) {
      await Job.updateOne(
        { _id: job._id, status: "open" },
        { $set: { status: "closed" } }
      );

      return res.status(400).json({
        success: false,
        message: "The application deadline has passed. This job is closed.",
      });
    }

    if (job.status !== "open") {
      return res.status(404).json({
        success: false,
        message: "This job is no longer available.",
      });
    }

    const profile = await JobSeekerProfile.findOne({ userId });

    if (!profile) {
      return res.status(400).json({
        success: false,
        message: "Please complete your profile before applying.",
      });
    }

    const existingApplication = await Application.findOne({
      job: job._id,
      jobSeeker: userId,
    }).select("_id");

    if (existingApplication) {
      return res.status(409).json({
        success: false,
        message: "You have already applied for this job.",
      });
    }

    const experienceText = profile.is_fresher
      ? "Fresher"
      : profile.experience?.length > 0
        ? profile.experience
            .map((exp) => {
              const title = exp.title || "";
              const company = exp.company || "";
              const description = exp.description || "";

              const position =
                title && company ? `${title} at ${company}` : title || company;
              return description
                ? `${position}${position ? ": " : ""}${description}`
                : position;
            })
            .filter(Boolean)
            .join(", ") || "Not specified"
        : "Not specified";

    const application = await Application.create({
      job: job._id,
      employer: job.employer,
      jobSeeker: userId,
      name: profile.full_name,
      email: profile.email,
      image: getFileUrl(profile.photo),
      university: profile.education?.[0]?.institute || "Not specified",
      experience: experienceText,
      salary: "Not specified",
      status: "New",
    });

    await Job.updateOne(
      { _id: job._id },
      { $inc: { applicationCount: 1 } }
    );

    await Invitation.updateMany(
      {
        candidate: profile._id,
        employer: job.employer,
        job: job._id,
        status: "pending",
      },
      { $set: { status: "accepted" } },
    );

    return res.status(201).json({
      success: true,
      message: "Application submitted successfully.",
      application,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "You have already applied for this job.",
      });
    }

    console.error("Apply To Job Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to submit application.",
    });
  }
}

// ==========================================
// GET ALL APPLICATIONS FOR LOGGED-IN EMPLOYER
// ==========================================

export async function getEmployerApplications(req, res) {
  try {
    const applications = await Application.find({
      employer: req.user._id,
    })
      .populate("job", "title description")
      .populate("jobSeeker", "name email")
      .sort({ appliedAt: -1 })
      .lean();

    // DEBUG 1: Check applicant IDs and saved names
    console.log(
      "APPLICATION DEBUG:",
      applications.map((app) => ({
        applicationId: app._id,
        jobSeekerId: app.jobSeeker?._id,
        populatedUserName: app.jobSeeker?.name,
        savedApplicationName: app.name,
      }))
    );

    const seekerIds = [
      ...new Set(
        applications
          .map((application) => application.jobSeeker?._id?.toString())
          .filter(Boolean)
      ),
    ];

    const [profiles, users] = await Promise.all([
      seekerIds.length
        ? JobSeekerProfile.find({
            userId: { $in: seekerIds },
          }).lean()
        : [],

      seekerIds.length
        ? User.find({
            _id: { $in: seekerIds },
          })
            .select("name email")
            .lean()
        : [],
    ]);

    // DEBUG 2: Check fetched profile names and IDs
    console.log(
      "PROFILE DEBUG:",
      profiles.map((profile) => ({
        userId: profile.userId,
        full_name: profile.full_name,
      }))
    );

    const profileMap = new Map(
      profiles.map((profile) => [
        profile.userId.toString(),
        profile,
      ])
    );

    const userMap = new Map(
      users.map((user) => [
        user._id.toString(),
        user,
      ])
    );

    const formattedApplications = applications.map((application) => {
      const seekerId = application.jobSeeker?._id?.toString();

      const profile = seekerId
        ? profileMap.get(seekerId)
        : null;

      const user = seekerId
        ? userMap.get(seekerId)
        : application.jobSeeker;

      const applicant = getApplicantDetails(
        application,
        profile,
        user
      );

      return {
        id: application._id.toString(),
        seekerId,

        ...applicant,

        job: application.job?.title || "Job no longer available",
        jobDescription: application.job?.description || "",

        status: application.status,

        appliedOn: application.appliedAt
          ? new Date(application.appliedAt).toLocaleDateString("en-GB", {
              day: "2-digit",
              month: "long",
              year: "numeric",
            })
          : "",

        appliedAt: application.appliedAt,
      };
    });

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
      .populate("job", "title description")
      .populate("jobSeeker", "name email")
      .lean();

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found or access denied.",
      });
    }

    const seekerId = application.jobSeeker?._id;

    const [profile, user] = await Promise.all([
      seekerId
        ? JobSeekerProfile.findOne({ userId: seekerId }).lean()
        : null,

      seekerId
        ? User.findById(seekerId).select("name email").lean()
        : null,
    ]);

    const applicant = getApplicantDetails(
      application,
      profile,
      user || application.jobSeeker
    );

    return res.status(200).json({
      success: true,
      message: "Application status updated successfully.",

      application: {
        id: application._id.toString(),

        ...applicant,

        job: application.job?.title || "Job no longer available",
        jobDescription: application.job?.description || "",

        status: application.status,

        appliedOn: application.appliedAt
          ? new Date(application.appliedAt).toLocaleDateString("en-GB", {
              day: "2-digit",
              month: "long",
              year: "numeric",
            })
          : "",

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


// ==========================================
// GET APPLICATIONS FOR LOGGED-IN JOB SEEKER
// ==========================================

export async function getMyApplications(req, res) {
  try {
    if (req.user.role !== "jobseeker") {
      return res.status(403).json({
        success: false,
        message: "Only job seekers can view their applications.",
      });
    }

    const applications = await Application.find({
      jobSeeker: req.user._id,
    })
      .populate(
        "job",
        [
          "jobId", // Original Career-Flux Job ID
          "title",
          "jobType",
          "workMode",
          "location",
          "vacancies",
          "experience",
          "qualification",
          "salary",
          "deadline",
          "skills",
          "description",
          "status",
        ].join(" ")
      )
      .populate("employer", "name")
      .sort({ appliedAt: -1 });

    const employerIds = [
      ...new Set(
        applications
          .map((application) => {
            const employer = application.employer;

            return employer?._id
              ? employer._id.toString()
              : null;
          })
          .filter(Boolean)
      ),
    ];

    const companyProfiles = employerIds.length
      ? await CompanyProfile.find({
          user: { $in: employerIds },
        }).lean()
      : [];

    const companyMap = new Map(
      companyProfiles.map((profile) => [
        profile.user?.toString(),
        profile,
      ])
    );

    const formattedApplications = applications.map((application) => {
      const job = application.job;
      const employer = application.employer;

      const employerId = employer?._id?.toString();

      const companyProfile = employerId
        ? companyMap.get(employerId)
        : null;

      const company = getCompanyDetails(
        companyProfile,
        employer
      );

      const jobDetails = job
        ? {
            // MongoDB ID: use this when submitting a complaint
            _id: job._id.toString(),

            // Original readable Career-Flux Job ID
            jobId: job.jobId || "",
            job_id: job.jobId || "",

            job_title: job.title || "",
            title: job.title || "",

            description: job.description || "",
            jobDescription: job.description || "",

            location: job.location || "",

            workMode: job.workMode || "",
            work_mode: job.workMode || "",

            jobType: job.jobType || "",
            job_type: job.jobType || "",

            salary: job.salary || "",

            required_skills: Array.isArray(job.skills)
              ? job.skills
              : [],

            skills: Array.isArray(job.skills)
              ? job.skills
              : [],

            experience_required: job.experience || "",
            experience: job.experience || "",

            qualification: job.qualification || "",

            vacancies: job.vacancies || 0,

            deadline: job.deadline || null,

            status: job.status || "",

            is_active: job.status === "open",
          }
        : null;

      return {
        id: application._id.toString(),
        application_id: application._id.toString(),

        status: application.status,

        appliedAt: application.appliedAt,
        applied_date: application.appliedAt,

        updated_at: application.updatedAt,

        job: jobDetails,

        company,

        name: application.name || "",
        email: application.email || "",
        image: application.image || "",

        university:
          application.university || "Not specified",

        experience:
          application.experience || "Not specified",

        applicantExperience:
          application.experience || "Not specified",

        // Readable Job ID, NOT MongoDB _id
        jobId: job?.jobId || "",

        jobTitle:
          job?.title || "Job no longer available",

        jobDescription:
          job?.description || "",

        location: job?.location || "",
        workMode: job?.workMode || "",
        jobType: job?.jobType || "",
        salary: job?.salary || "",

        skills: Array.isArray(job?.skills)
          ? job.skills
          : [],

        companyName: company.company_name,
        companyLogo: company.logo,
        companyIndustry: company.industry,
      };
    });

    return res.status(200).json({
      success: true,
      count: formattedApplications.length,
      applications: formattedApplications,
    });
  } catch (error) {
    console.error("Get My Applications Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch your applications.",
    });
  }
}
