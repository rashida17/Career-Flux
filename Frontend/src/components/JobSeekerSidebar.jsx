import {
  Gauge,
  IdCard,
  Award,
  ScrollText,
  BriefcaseBusiness,
  Send,
  Video,
  Compass,
  FileCheck2,
  SlidersHorizontal,
  LogOut,
} from "lucide-react";
import Sidebar from "./design/Sidebar";
import { performLogout } from "./Logout";

// Supports both sidebar labels and existing component navigation keys.
export const navigationMap = {
  dashboard: "Dashboard",
  "my-profile": "My Profile",
  profile: "My Profile",
  "my-skills": "My Skills",
  "my-resume": "My Resume",
  resume: "My Resume",
  "find-jobs": "Find Jobs",
  "browse-jobs": "Find Jobs",
  "my-applications": "My Applications",
  interviews: "Interviews",
  "career-roadmap": "Career Roadmap",
  roadmap: "Career Roadmap",
  "reports-complaints": "Reports & Complaints",
  "report-complaints": "Reports & Complaints",
  "reports & complaints": "Reports & Complaints",
  reports: "Reports & Complaints",
  complaints: "Reports & Complaints",
  settings: "Settings",
  logout: "Logout",
};

const JOB_SEEKER_NAVIGATION_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: Gauge },
  { id: "my-profile", label: "My Profile", icon: IdCard },
  { id: "my-skills", label: "My Skills", icon: Award },
  { id: "my-resume", label: "My Resume", icon: ScrollText },
  { id: "find-jobs", label: "Find Jobs", icon: BriefcaseBusiness },
  { id: "my-applications", label: "My Applications", icon: Send },
  { id: "interviews", label: "Interviews", icon: Video },
  { id: "career-roadmap", label: "Career Roadmap", icon: Compass },
  { id: "reports-complaints", label: "Reports & Complaints", icon: FileCheck2 },
  { id: "settings", label: "Settings", icon: SlidersHorizontal },
  { id: "logout", label: "Logout", icon: LogOut },
];

export const resolveJobSeekerTab = (tab) => {
  if (!tab) return "Dashboard";
  const normalized = String(tab).trim().toLowerCase();
  return navigationMap[normalized] || tab;
};

export default function JobSeekerSidebar({
  navigationItems = JOB_SEEKER_NAVIGATION_ITEMS,
  activeTab,
  onNavigate,
  workspaceLabel = "Job Seeker Workspace",
  isOpen = false,
  onClose,
  className = "",
}) {
  const resolvedActiveTab = resolveJobSeekerTab(activeTab);

  const handleNavigate = async (target, state) => {
    const key =
      typeof target === "string"
        ? target
        : target?.id || target?.label || "";
    const resolvedLabel = resolveJobSeekerTab(key);

    if (resolvedLabel === "Logout") {
      onClose?.();
      await performLogout();
    }

    onNavigate?.(resolvedLabel, state);
  };

  return (
    <Sidebar
      navigationItems={navigationItems}
      activeTab={resolvedActiveTab}
      onNavigate={handleNavigate}
      workspaceLabel={workspaceLabel}
      isOpen={isOpen}
      onClose={onClose}
      className={className}
    />
  );
}