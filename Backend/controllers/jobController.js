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

    const job = await Job.create({
      employer: req.user._id,
      title: jobTitle,
      jobType,
      workMode,
      location,
      vacancies: Number(vacancies),
      experience,
      qualification,
      salary: salary || "",
      deadline,
      skills,
      description,
      status: "open",
    });

    return res.status(201).json({
      success: true,
      message: "Job published successfully!",
      job,
    });
  } catch (error) {
    console.error("Create Job Error:", error);

    return res.status(400).json({
      success: false,
      message: error.message || "Unable to publish job.",
    });
  }
}

// Get jobs posted by the logged-in employer with company logo
export async function getMyJobs(req, res) {
  try {
    const [jobs, companyProfile] = await Promise.all([
      Job.find({
        employer: req.user._id,
      }).sort({ createdAt: -1 }),

      CompanyProfile.findOne({
        user: req.user._id,
      }).select("companyName logo"),
    ]);

    const jobsWithCompany = jobs.map((job) => ({
      ...job.toObject(),
      companyName: companyProfile?.companyName || "",
      companyLogo: companyProfile?.logo || "",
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