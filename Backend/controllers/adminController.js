
import User from "../models/User.js";
import Job from "../models/Job.js";
import Application from "../models/Application.js";
import JobSeekerProfile from "../models/JobSeekerProfile.js";
import EmployerProfile from "../models/EmployerProfile.js";

// Attach actual profile names and photos to users
async function attachProfilePhotos(users) {
  const userIds = users.map((user) => user._id);

  const [jobSeekerProfiles, employerProfiles] = await Promise.all([
    JobSeekerProfile.find({
      userId: { $in: userIds },
    }).select("userId full_name photo"),

    EmployerProfile.find({
      user: { $in: userIds },
    }).select("user fullName photo"),
  ]);

  const jobSeekerProfilesMap = new Map(
    jobSeekerProfiles.map((profile) => [
      profile.userId.toString(),
      profile,
    ])
  );

  const employerProfilesMap = new Map(
    employerProfiles.map((profile) => [
      profile.user.toString(),
      profile,
    ])
  );

  return users.map((user) => {
    const userId = user._id.toString();

    const profile =
      user.role === "jobseeker"
        ? jobSeekerProfilesMap.get(userId)
        : employerProfilesMap.get(userId);

    const profileName =
      user.role === "jobseeker"
        ? profile?.full_name
        : profile?.fullName;

    return {
      ...user.toObject(),

      name:
        profileName?.trim() ||
        user.name?.trim() ||
        "Name not provided",

      photo: profile?.photo || "",
    };
  });
}

// GET: Fetch all registered users
export async function getAllUsers(req, res, next) {
  try {
    const users = await User.find({
      role: { $in: ["jobseeker", "employer"] },
    })
      .select("name email role isActive createdAt")
      .sort({ createdAt: -1 });

    const usersWithPhotos = await attachProfilePhotos(users);

    res.status(200).json({
      message: "Users fetched successfully",
      totalUsers: users.length,
      users: usersWithPhotos,
    });
  } catch (error) {
    next(error);
  }
}

// PATCH: Activate or deactivate an account
export async function updateUserStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        message: "isActive must be true or false",
      });
    }

    const user = await User.findOneAndUpdate(
      {
        _id: id,
        role: { $in: ["jobseeker", "employer"] },
      },
      { $set: { isActive } },
      { new: true, runValidators: true }
    ).select("name email role isActive");

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    res.status(200).json({
      message: `Account ${isActive ? "activated" : "deactivated"} successfully`,
      user,
    });
  } catch (error) {
    next(error);
  }
}

// GET: Fetch users registered in the last 24 hours
export async function getRecentUsers(req, res, next) {
  try {
    const last24Hours = new Date(
      Date.now() - 24 * 60 * 60 * 1000
    );

    const users = await User.find({
      role: { $in: ["jobseeker", "employer"] },
      createdAt: { $gte: last24Hours },
    })
      .select("name email role isActive createdAt")
      .sort({ createdAt: -1 });

    const usersWithPhotos = await attachProfilePhotos(users);

    res.status(200).json({
      message: "Recent users fetched successfully",
      totalUsers: users.length,
      users: usersWithPhotos,
    });
  } catch (error) {
    next(error);
  }
}

// Calculate percentage growth compared with previous week
function calculateGrowth(current, previous) {
  if (previous === 0) {
    return current === 0 ? 0 : null;
  }

  return Math.round(((current - previous) / previous) * 100);
}

// GET: Admin dashboard statistics and chart data
export async function getDashboardStats(req, res, next) {
  try {
    const now = new Date();

    const currentWeekStart = new Date(
      now.getTime() - 7 * 24 * 60 * 60 * 1000
    );

    const previousWeekStart = new Date(
      now.getTime() - 14 * 24 * 60 * 60 * 1000
    );

    const userRoles = {
      role: { $in: ["jobseeker", "employer"] },
    };

    const currentWeek = {
      createdAt: {
        $gte: currentWeekStart,
        $lte: now,
      },
    };

    const previousWeek = {
      createdAt: {
        $gte: previousWeekStart,
        $lt: currentWeekStart,
      },
    };

    const [
      totalUsers,
      jobSeekers,
      companies,
      totalJobs,
      totalApplications,
      currentUsers,
      previousUsers,
      currentJobSeekers,
      previousJobSeekers,
      currentCompanies,
      previousCompanies,
      currentJobs,
      previousJobs,
      currentApplications,
      previousApplications,
    ] = await Promise.all([
      User.countDocuments(userRoles),
      User.countDocuments({ role: "jobseeker" }),
      User.countDocuments({ role: "employer" }),
      Job.countDocuments(),
      Application.countDocuments(),

      User.countDocuments({
        ...userRoles,
        ...currentWeek,
      }),

      User.countDocuments({
        ...userRoles,
        ...previousWeek,
      }),

      User.countDocuments({
        role: "jobseeker",
        ...currentWeek,
      }),

      User.countDocuments({
        role: "jobseeker",
        ...previousWeek,
      }),

      User.countDocuments({
        role: "employer",
        ...currentWeek,
      }),

      User.countDocuments({
        role: "employer",
        ...previousWeek,
      }),

      Job.countDocuments(currentWeek),
      Job.countDocuments(previousWeek),

      Application.countDocuments(currentWeek),
      Application.countDocuments(previousWeek),
    ]);

    // Last six months user growth
    const chartStartDate = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth() - 5,
        1
      )
    );

    const monthlyResults = await User.aggregate([
      {
        $match: {
          ...userRoles,
          createdAt: {
            $gte: chartStartDate,
            $lte: now,
          },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" },
          },
          users: { $sum: 1 },
        },
      },
    ]);

    // Include months with zero registrations
    const monthlyGrowth = [];

    for (let i = 0; i < 6; i++) {
      const monthDate = new Date(
        Date.UTC(
          now.getUTCFullYear(),
          now.getUTCMonth() - 5 + i,
          1
        )
      );

      const year = monthDate.getUTCFullYear();
      const month = monthDate.getUTCMonth() + 1;

      const result = monthlyResults.find(
        (item) =>
          item._id.year === year &&
          item._id.month === month
      );

      monthlyGrowth.push({
        month: monthDate.toLocaleString("en-US", {
          month: "short",
          timeZone: "UTC",
        }),
        users: result ? result.users : 0,
      });
    }

    // User distribution
    const userDistribution = [
      {
        name: "Job Seekers",
        value: jobSeekers,
        color: "#C84B31",
      },
      {
        name: "Companies",
        value: companies,
        color: "#E48D76",
      },
    ];

    res.status(200).json({
      message: "Dashboard statistics fetched successfully",

      stats: {
        totalUsers,
        jobSeekers,
        companies,
        totalJobs,
        totalApplications,
      },

      growth: {
        totalUsers: calculateGrowth(currentUsers, previousUsers),

        jobSeekers: calculateGrowth(
          currentJobSeekers,
          previousJobSeekers
        ),

        companies: calculateGrowth(
          currentCompanies,
          previousCompanies
        ),

        totalJobs: calculateGrowth(currentJobs, previousJobs),

        totalApplications: calculateGrowth(
          currentApplications,
          previousApplications
        ),
      },

      monthlyGrowth,
      userDistribution,
    });
  } catch (error) {
    next(error);
  }
}
