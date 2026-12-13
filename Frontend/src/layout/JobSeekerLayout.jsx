import { useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { Menu } from "lucide-react";
import JobSeekerSidebar from "../components/JobSeekerSidebar";

const DEFAULT_JOB_SEEKER_USER = {
  name: "Ahmed",
  isFirstLogin: false,
  profileStrength: 65,
  profileCompletionProgress: 65,
  totalSkills: 8,
  verifiedSkills: 5,
  skills: ["React", "JavaScript", "HTML", "CSS", "Tailwind CSS"],
  skillProofs: [
    { id: 1, name: "React", evidenceCount: 2 },
    { id: 2, name: "JavaScript", evidenceCount: 1 },
    { id: 3, name: "Tailwind CSS", evidenceCount: 0 },
    { id: 4, name: "HTML", evidenceCount: 1 },
    { id: 5, name: "CSS", evidenceCount: 0 },
  ],
  targetJobTitle: "Frontend Developer",
  hasCv: true,
  totalApplications: 12,
  underReview: 3,
  pendingInvitations: 2,
  upcomingInterviews: 1,
  recommendedJobs: [
    { id: 1, title: "React Developer", company: "TechNova", location: "Lahore", match: "Strong" },
    { id: 2, title: "Frontend Intern", company: "PixelWorks", location: "Remote", match: "Medium" },
    { id: 3, title: "UI Engineer", company: "CodeCraft", location: "Karachi", match: "Weak" },
  ],
  skillSuggestions: [
    { name: "TypeScript", reason: "Required in 12 jobs for your target role" },
    { name: "Next.js", reason: "Required in 8 jobs for your target role" },
    { name: "Accessibility (ARIA)", reason: "Recommended in 6 jobs for your target role" },
  ],
  applications: [
    { id: 1, jobTitle: "React Developer", company: "TechNova", appliedDate: "2026-10-28", status: "in_review" },
    { id: 2, jobTitle: "Web Developer", company: "SoftEdge", appliedDate: "2026-10-25", status: "applied" },
  ],
  roadmap: {
    targetJobTitle: "Frontend Developer",
    learned: 3,
    total: 7,
    missingSkills: [
      { name: "TypeScript", resourceUrl: "#" },
      { name: "Testing (Jest)", resourceUrl: "#" },
      { name: "Next.js", resourceUrl: "#" },
    ],
  },
};

const ROUTE_BY_TAB = {
  Dashboard: "/jobseekerdashboard",
  "My Profile": "/jobseekerdashboard/profile",
  "My Skills": "/jobseekerdashboard/skills",
  "My Resume": "/jobseekerdashboard/resume",
  "Find Jobs": "/jobseekerdashboard/jobs",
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
  "/jobseekerdashboard/jobs": "Find Jobs",
  "/jobseekerdashboard/applications": "My Applications",
  "/jobseekerdashboard/roadmap": "Career Roadmap",
  "/jobseekerdashboard/reports-complaints": "Reports & Complaints",
};
export default function JobSeekerLayout({ user = DEFAULT_JOB_SEEKER_USER }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();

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

          <Outlet context={{ user, onNavigate: handleNavigate }} />
        </div>
      </div>
    </div>
  );
}