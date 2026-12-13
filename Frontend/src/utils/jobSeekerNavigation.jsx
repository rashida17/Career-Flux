export const JOB_SEEKER_ROUTES = {
  Dashboard: "/jobseekerdashboard",
  "My Profile": "/jobseekerdashboard/profile",
  "My Skills": "/jobseekerdashboard/skills",
  "Find Jobs": "/jobseekerdashboard/jobs",
  "My Applications": "/jobseekerdashboard/applications",
  Interviews: "/jobseekerdashboard/interviews",
  "Career Roadmap": "/jobseekerdashboard/roadmap",
  Settings: "/jobseekerdashboard/settings",
  Logout: "/logout",
};

export function createJobSeekerNavigate(navigate) {
  return (labelOrPath, params) => {
    if (!labelOrPath) return;

    if (labelOrPath.startsWith("/")) {
      navigate(labelOrPath, params ? { state: params } : undefined);
      return;
    }

    const targetPath = JOB_SEEKER_ROUTES[labelOrPath];
    if (targetPath) {
      navigate(targetPath, params ? { state: params } : undefined);
    }
  };
}