import { useCallback, useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { Menu } from "lucide-react";
import JobSeekerSidebar from "../components/JobSeekerSidebar";
import { JOB_SEEKER_JOBS_PATH } from "../utils/jobSeekerNavigation";
import { useAuth } from "../context/AuthContext";
import {
  fetchJobSeekerProfile,
  getJobSeekerProfileToken,
} from "../api/jobSeekerProfile";
import { getSkills } from "../api/jobSeekerSkills";
import { fetchJobs, fetchMyApplications, submitApplication } from "../api/jobs";

const ROUTE_BY_TAB = {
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

const TAB_BY_PATH = {
  "/jobseekerdashboard": "Dashboard",
  "/jobseekerdashboard/profile": "My Profile",
  "/jobseekerdashboard/skills": "My Skills",
  "/jobseekerdashboard/resume": "My Resume",
  [JOB_SEEKER_JOBS_PATH]: "Find Jobs",
  "/jobseekerdashboard/applications": "My Applications",
  "/jobseekerdashboard/roadmap": "Career Roadmap",
  "/jobseekerdashboard/reports-complaints": "Reports & Complaints",
};
export default function JobSeekerLayout({ user: propUser }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user: authUser } = useAuth();
  const [dashboardUser, setDashboardUser] = useState({
    name: propUser?.name || authUser?.name || "",
    profileStrength: 0,
    profileCompletionProgress: 0,
    totalSkills: 0,
    verifiedSkills: 0,
    skills: [],
    skillProofs: [],
    targetJobTitle: "",
    totalApplications: 0,
    underReview: 0,
    pendingInvitations: 0,
    upcomingInterviews: 0,
    applications: [],
    recommendedJobs: [],
    skillSuggestions: [],
    roadmap: null,
  });
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState("");
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const loadDashboard = useCallback(async () => {
    const token = getJobSeekerProfileToken();
    if (!token) {
      setDashboardLoading(false);
      setDashboardError("Please sign in again to load your dashboard.");
      return;
    }

    setDashboardLoading(true);
    setDashboardError("");

    try {
      const [profileResult, skillsResult, applicationsResult, jobsResult, invitationsResult] =
        await Promise.all([
          fetchJobSeekerProfile(token),
          getSkills(),
          fetchMyApplications(token),
          fetchJobs(token),
          fetch(
            `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/jobseeker/invitations`,
            { headers: { Authorization: `Bearer ${token}` } }
          ).then(async (response) => ({
            ok: response.ok,
            data: await response.json().catch(() => ({})),
          })),
        ]);

      if (!profileResult.response.ok) {
        throw new Error(profileResult.data.message || "Unable to load your profile.");
      }
      if (!skillsResult.ok) {
        throw new Error(skillsResult.data.message || "Unable to load your skills.");
      }
      if (!applicationsResult.res.ok) {
        throw new Error(applicationsResult.data.message || "Unable to load your applications.");
      }
      if (!jobsResult.res.ok) {
        throw new Error(jobsResult.data.message || "Unable to load jobs.");
      }

      const profile = profileResult.data.profile || {};
      const skillRows = Array.isArray(skillsResult.data.skills)
        ? skillsResult.data.skills
        : [];
      const applications = Array.isArray(applicationsResult.data.applications)
        ? applicationsResult.data.applications
        : [];
      const openJobs = Array.isArray(jobsResult.data.jobs)
        ? jobsResult.data.jobs
        : [];
      const invitations = invitationsResult.ok && Array.isArray(invitationsResult.data.invitations)
        ? invitationsResult.data.invitations
        : [];

      const skills = skillRows.map((skill) => skill.skill_name).filter(Boolean);
      const skillProofs = skillRows.map((skill) => ({
        id: skill._id,
        name: skill.skill_name,
        evidenceCount: Array.isArray(skill.evidence) ? skill.evidence.length : 0,
        evidence: skill.evidence || [],
      }));
      const verifiedSkills = skillProofs.filter(
        (skill) => skill.evidenceCount > 0
      ).length;

      const normalizedApplications = applications.map((application) => {
        const rawStatus = String(application.status || "").toLowerCase();
        let status = "applied";
        if (rawStatus === "shortlisted" || rawStatus === "in_review") status = "in_review";
        if (rawStatus === "accepted") status = "accepted";
        if (rawStatus === "rejected") status = "rejected";

        return {
          id: application.id,
          jobTitle: application.jobTitle || application.job?.title || "Job",
          company:
            application.companyName ||
            application.company?.company_name ||
            "Company",
          appliedDate: application.appliedAt || application.applied_date,
          status,
        };
      });

      const underReview = normalizedApplications.filter(
        (application) => application.status === "in_review"
      ).length;

      const now = Date.now();
      const pendingInvitations = invitations.filter(
        (invitation) =>
          String(invitation.status).toLowerCase() === "pending" &&
          (!invitation.deadline || new Date(invitation.deadline).getTime() >= now)
      ).length;
      const upcomingInterviews = invitations.filter(
        (invitation) =>
          String(invitation.status).toLowerCase() === "accepted" &&
          (!invitation.deadline || new Date(invitation.deadline).getTime() >= now)
      ).length;

      const normalizedSkills = skills.map((skill) => skill.toLowerCase());
      const demand = new Map();
      openJobs.forEach((job) => {
        (Array.isArray(job.skills) ? job.skills : []).forEach((skill) => {
          const name = String(skill).trim();
          if (name) demand.set(name, (demand.get(name) || 0) + 1);
        });
      });

      const skillSuggestions = [...demand.entries()]
        .filter(([skill]) => !normalizedSkills.includes(skill.toLowerCase()))
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([name, count]) => ({
          name,
          reason: `Requested in ${count} open ${count === 1 ? "job" : "jobs"}`,
        }));

      const recommendedJobs = openJobs
        .map((job) => {
          const jobSkills = Array.isArray(job.skills) ? job.skills : [];
          const matchingSkills = jobSkills.filter((skill) =>
            normalizedSkills.includes(String(skill).toLowerCase())
          );
          const postedDate = job.createdAt ? new Date(job.createdAt) : null;
          const daysAgo = postedDate
            ? Math.max(0, Math.floor((now - postedDate.getTime()) / 86400000))
            : null;

          return {
            id: job._id,
            title: job.title,
            company: job.companyName || "Company",
            location: job.location || "Location not specified",
            salary: job.salary || "",
            postedTime:
              daysAgo === null
                ? "Recently posted"
                : daysAgo === 0
                  ? "Today"
                  : `${daysAgo} day${daysAgo === 1 ? "" : "s"} ago`,
            type: job.jobType || job.workMode || "Job",
            skills: jobSkills,
            description: job.description || "No description provided.",
            match: matchingSkills.length > 0 ? "Strong" : "Available",
          };
        })
        .sort((a, b) => {
          const rank = { Strong: 0, Available: 1 };
          return rank[a.match] - rank[b.match];
        })
        .slice(0, 6);

      setDashboardUser({
        name: profile.full_name || authUser?.name || propUser?.name || "there",
        isFirstLogin: false,
        profileStrength: Number(profile.profileStrength || 0),
        profileCompletionProgress: Number(profile.profileStrength || 0),
        totalSkills: skillRows.length,
        verifiedSkills,
        skills,
        skillProofs,
        targetJobTitle: profile.target_job_title || "",
        totalApplications: normalizedApplications.length,
        underReview,
        pendingInvitations,
        upcomingInterviews,
        applications: normalizedApplications,
        recommendedJobs,
        skillSuggestions,
        roadmap: null,
      });
    } catch (error) {
      setDashboardError(error.message || "Unable to load your dashboard.");
    } finally {
      setDashboardLoading(false);
    }
  }, [authUser?.name, propUser?.name]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const normalizedPath =
    pathname.length > 1 && pathname.endsWith("/")
      ? pathname.slice(0, -1)
      : pathname;

  const activeTab = TAB_BY_PATH[normalizedPath] || "Dashboard";

  useEffect(() => {
    setSidebarOpen(false);
  }, [normalizedPath]);

  const handleNavigate = (target, state) => {
    if (!target) return;

    setSidebarOpen(false);

    if (target === "Logout") {
      navigate("/login");
      return;
    }

    const destination =
      ROUTE_BY_TAB[target] ||
      (String(target).startsWith("/")
        ? target
        : "/jobseekerdashboard");

    navigate(destination, state ? { state } : undefined);
  };

  const handleApplyJob = async (job) => {
    const token = getJobSeekerProfileToken();
    if (!token) return;

    try {
      await submitApplication(job.id, token);
      await loadDashboard();
    } catch (error) {
      setDashboardError(error.message || "Unable to submit application.");
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 lg:flex-row lg:items-start">
        <JobSeekerSidebar
          activeTab={activeTab}
          onNavigate={handleNavigate}
          workspaceLabel="Job Seeker Workspace"
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />

        <div className="min-w-0 flex-1">
          <div className="mb-4 flex items-center justify-between lg:hidden">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 shadow-2xs"
            >
              <Menu size={18} />
              <span>Menu</span>
            </button>
          </div>

          {dashboardError && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
            >
              {dashboardError}
            </div>
          )}

          {dashboardLoading ? (
            <div className="space-y-4" aria-label="Loading dashboard">
              <div className="h-28 animate-pulse rounded-2xl border border-stone-200 bg-white" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[0, 1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="h-32 animate-pulse rounded-2xl border border-stone-200 bg-white"
                  />
                ))}
              </div>
            </div>
          ) : (
            <Outlet
              context={{
                user: dashboardUser,
                onNavigate: handleNavigate,
                onApplyJob: handleApplyJob,
                refreshDashboard: loadDashboard,
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}