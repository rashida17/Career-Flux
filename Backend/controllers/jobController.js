
import Job from "../models/Job.js";
import CompanyProfile from "../models/CompanyProfile.js";

// Get today's date according to Pakistan time
function getPakistanTodayStart() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find((part) => part.type === "year").value;
  const month = parts.find((part) => part.type === "month").value;
  const day = parts.find((part) => part.type === "day").value;

  return new Date(`${year}-${month}-${day}T00:00:00.000Z`);
}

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
      companyId: company?._id?.toString() || "",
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
    const todayStart = getPakistanTodayStart();

    // Automatically close expired open jobs of this employer
    await Job.updateMany(
      {
        employer: req.user._id,
        status: "open",
        deadline: { $lt: todayStart },
      },
      {
        $set: { status: "closed" },
      }
    );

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
      companyId: company?._id?.toString() || "",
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

// Manually close a job
export async function closeJob(req, res) {
  try {
    const job = await Job.findOne({
      _id: req.params.id,
      employer: req.user._id,
    });

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job not found.",
      });
    }

    if (job.status === "closed") {
      return res.status(200).json({
        success: true,
        message: "This job is already closed.",
        job,
      });
    }

    job.status = "closed";
    await job.save();

    return res.status(200).json({
      success: true,
      message: "Job closed successfully!",
      job,
    });
  } catch (error) {
    console.error("Close Job Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Unable to close job.",
    });
  }
}

// Edit an existing job
export async function updateJob(req, res) {
  try {
    const job = await Job.findOne({
      _id: req.params.id,
      employer: req.user._id,
    });

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job not found.",
      });
    }

    const {
      jobTitle,
      title,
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

    // Update only the fields sent by the frontend
    if (jobTitle !== undefined || title !== undefined) {
      job.title = jobTitle ?? title;
    }

    if (jobType !== undefined) job.jobType = jobType;

    if (workMode !== undefined) job.workMode = workMode;

    if (location !== undefined) {
      job.location =
        (workMode ?? job.workMode) === "Remote"
          ? "Remote"
          : String(location).trim();
    } else if (workMode === "Remote") {
      job.location = "Remote";
    }

    if (vacancies !== undefined) {
      job.vacancies = Number(vacancies);
    }

    if (experience !== undefined) {
      job.experience = experience;
    }

    if (qualification !== undefined) {
      job.qualification = qualification;
    }

    if (salary !== undefined) {
      job.salary = salary;
    }

    if (deadline !== undefined) {
      job.deadline = deadline;
    }

    if (skills !== undefined) {
      job.skills = skills;
    }

    if (description !== undefined) {
      job.description = description;
    }

    // Keep the existing job status unchanged
    await job.save();

    return res.status(200).json({
      success: true,
      message: "Job updated successfully!",
      job,
    });
  } catch (error) {
    console.error("Update Job Error:", error);
    return res.status(400).json({
      success: false,
      message: error.message || "Unable to update job.",
    });
  }
}

// Get all open jobs for job seekers
export async function getOpenJobs(req, res) {
  try {
    const todayStart = getPakistanTodayStart();

    // Automatically close all expired open jobs
    await Job.updateMany(
      {
        status: "open",
        deadline: { $lt: todayStart },
      },
      {
        $set: { status: "closed" },
      }
    );

    // Only return open jobs with today's or a future deadline
    const jobs = await Job.find({
      status: "open",
      deadline: { $gte: todayStart },
    })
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
