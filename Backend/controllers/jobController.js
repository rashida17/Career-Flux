
import Job from "../models/Job.js";
import CompanyProfile from "../models/CompanyProfile.js";

// Create a new job
export async function createJob(req, res) {
  try {
    const {
      jobTitle,
      jobType,
      workMode,
      location,
      vacancies,
      experience,
      qualification,
      salary,
      deadline,
      skills,
      description,
    } = req.body;

    const company = await CompanyProfile.findOne({
      user: req.user._id,
    }).select("companyName logo");

    const job = await Job.create({
      employer: req.user._id,
      title: jobTitle,
      jobType,
      workMode,

      // Remote jobs do not require a city/location.
      location:
        workMode === "Remote" ? "Remote" : (location || "").trim(),

      vacancies: Number(vacancies),
      experience,
      qualification,
      salary: salary || "",
      deadline,
      skills,
      description,
      status: "open",
    });

    const jobData = {
      ...job.toObject(),
      companyName: company?.companyName || req.user.name || "",
      companyLogo: company?.logo || "",
    };

    return res.status(201).json({
      success: true,
      message: "Job published successfully!",
      job: jobData,
    });
  } catch (error) {
    console.error("Create Job Error:", error);

    return res.status(400).json({
      success: false,
      message: error.message || "Unable to publish job.",
    });
  }
}

// Get jobs posted by the logged-in employer
export async function getMyJobs(req, res) {
  try {
    const [jobs, company] = await Promise.all([
      Job.find({
        employer: req.user._id,
      }).sort({ createdAt: -1 }),

      CompanyProfile.findOne({
        user: req.user._id,
      }).select("companyName logo"),
    ]);

    const jobsWithCompany = jobs.map((job) => ({
      ...job.toObject(),
      companyName: company?.companyName || req.user.name || "",
      companyLogo: company?.logo || "",
    }));

    return res.status(200).json({
      success: true,
      count: jobsWithCompany.length,
      jobs: jobsWithCompany,
    });
  } catch (error) {
    console.error("Get My Jobs Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch your posted jobs.",
    });
  }
}

// Get all open jobs
export async function getOpenJobs(req, res) {
  try {
    const jobs = await Job.find({ status: "open" })
      .populate("employer", "name email")
      .sort({ createdAt: -1 });

    const employerIds = [
      ...new Set(
        jobs
          .map((job) => job.employer?._id?.toString())
          .filter(Boolean)
      ),
    ];

    const companies = await CompanyProfile.find({
      user: { $in: employerIds },
    }).select("user companyName logo");

    const companyMap = new Map(
      companies.map((company) => [
        company.user.toString(),
        company,
      ])
    );

    const jobsWithCompany = jobs.map((job) => {
      const employerId = job.employer?._id?.toString();
      const company = companyMap.get(employerId);

      return {
        ...job.toObject(),
        companyName:
          company?.companyName || job.employer?.name || "",
        companyLogo: company?.logo || "",
        companyId: company?._id?.toString() || "",
      };
    });

    return res.status(200).json({
      success: true,
      count: jobsWithCompany.length,
      jobs: jobsWithCompany,
    });
  } catch (error) {
    console.error("Get Open Jobs Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch jobs.",
    });
  }
}
