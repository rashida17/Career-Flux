export const JOB_SEEKER_JOBS_PATH = "/jobseekerdashboard/jobs";

export const JOB_SEEKER_ROUTES = {
  Dashboard: "/jobseekerdashboard",
  "My Profile": "/jobseekerdashboard/profile",
  "My Skills": "/jobseekerdashboard/skills",
  "My Resume": "/jobseekerdashboard/resume",
  "Find Jobs": JOB_SEEKER_JOBS_PATH,
  "My Applications": "/jobseekerdashboard/applications",
  Interviews: "/jobseekerdashboard/applications",
  "Career Roadmap": "/jobseekerdashboard/roadmap",
  "Reports & Complaints": "/jobseekerdashboard/reports-complaints",
  Settings: "/jobseekerdashboard/profile",
};

export function getBrowseJobsPath(role, isAuthenticated, status) {
  const roleKey = String(role || "").toLowerCase();
  const normalizedRole = roleKey === "provider" ? "employer" : roleKey;

  if (status === "checking" || !isAuthenticated) return "/jobs";
  return normalizedRole === "jobseeker" ? JOB_SEEKER_JOBS_PATH : "/jobs";
}

export function createJobSeekerNavigate(navigate) {
  return (labelOrPath, params) => {
    if (!labelOrPath) return false;

    if (typeof labelOrPath === "string" && labelOrPath.startsWith("/")) {
      navigate(labelOrPath, params ? { state: params } : undefined);
      return true;
    }

    const targetPath = JOB_SEEKER_ROUTES[labelOrPath];
    if (targetPath) {
      navigate(targetPath, params ? { state: params } : undefined);
      return true;
    }

    return false;
  };
}