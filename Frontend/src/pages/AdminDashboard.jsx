
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import DashboardLayout from "../components/DashboardLayout";

import PlatformChart from "../components/admin/PlatformChart";
import UserDistributionChart from "../components/admin/UserDistributionChart";
import RecentComplaints from "../components/admin/RecentComplaints";
import CompanyVerification from "../components/admin/CompanyVerification";
import ManageAccounts from "../components/admin/ManageAccounts";

import {
  Users,
  UserRound,
  Building2,
  BriefcaseBusiness,
  FileText,
  TrendingUp,
  LayoutDashboard,
  ChartNoAxesColumn,
  MessageSquareWarning,
  ShieldCheck,
  Settings,
} from "lucide-react";

const API_BASE = "http://localhost:5000";

// Admin Sidebar Fields
const adminNavigationItems = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Analytics", icon: ChartNoAxesColumn },
  { label: "Manage Accounts", icon: Users },
  { label: "Reports & Complaints", icon: MessageSquareWarning },
  { label: "Company Verification", icon: ShieldCheck },
  { label: "Settings", icon: Settings },
];

export default function AdminDashboard() {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("Dashboard");

  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch dashboard statistics and chart data
  useEffect(() => {
    const controller = new AbortController();

    const fetchDashboardStats = async () => {
      try {
        setLoading(true);
        setError("");

        const token =
          localStorage.getItem("careerFluxToken") ||
          sessionStorage.getItem("careerFluxToken") ||
          localStorage.getItem("token") ||
          sessionStorage.getItem("token");

        if (!token) {
          throw new Error("Authentication token not found. Please log in again.");
        }

        const response = await fetch(
          `${API_BASE}/api/admin/dashboard-stats`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            signal: controller.signal,
          }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.message || "Unable to fetch dashboard statistics."
          );
        }

        setDashboardData(result);
      } catch (err) {
        if (err.name === "AbortError") return;

        console.error("Dashboard statistics error:", err);
        setError(err.message || "Something went wrong.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchDashboardStats();

    return () => controller.abort();
  }, []);

  // Sidebar Navigation
  const handleNavigate = (label) => {
  const routes = {
    "Manage Accounts": "/admin/manage-accounts",
    "Company Verification": "/admin/company-verification",
    "Reports & Complaints": "/admin/reports-complaints",
  };

  if (routes[label]) {
    setActiveTab(label);
    navigate(routes[label]);
    return;
  }

  if (label === "Dashboard") {
    setActiveTab("Dashboard");
    navigate("/admin");
    return;
  }

  setActiveTab(label);
};

  // Dynamic statistics
  const stats = [
    {
      title: "Total Users",
      value: dashboardData?.stats?.totalUsers,
      growth: dashboardData?.growth?.totalUsers,
      icon: Users,
    },
    {
      title: "Job Seekers",
      value: dashboardData?.stats?.jobSeekers,
      growth: dashboardData?.growth?.jobSeekers,
      icon: UserRound,
    },
    {
      title: "Companies",
      value: dashboardData?.stats?.companies,
      growth: dashboardData?.growth?.companies,
      icon: Building2,
    },
    {
      title: "Total Jobs",
      value: dashboardData?.stats?.totalJobs,
      growth: dashboardData?.growth?.totalJobs,
      icon: BriefcaseBusiness,
    },
    {
      title: "Total Applications",
      value: dashboardData?.stats?.totalApplications,
      growth: dashboardData?.growth?.totalApplications,
      icon: FileText,
    },
  ];

  const formatGrowth = (growth) => {
    if (growth === null || growth === undefined) {
      return "New";
    }

    if (growth > 0) {
      return `+${growth}%`;
    }

    return `${growth}%`;
  };

  return (
    <DashboardLayout
      navigationItems={adminNavigationItems}
      activeTab={activeTab}
      onNavigate={handleNavigate}
      workspaceLabel="Admin Workspace"
      menuTitle="Admin Menu"
      welcomeTitle="Welcome back, Admin!"
      welcomeSubtitle="Here's what's happening with your platform today."
    >
      {/* Statistics Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.title}
              className="flex min-w-0 items-center justify-between rounded-2xl border border-stone-200 border-l-4 border-l-brand-500 bg-white p-4 transition hover:border-brand-200 hover:border-l-brand-500 hover:shadow-soft"
            >
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  {stat.title}
                </p>

                <h2 className="mt-2 text-2xl font-extrabold text-slate-900">
                  {loading
                    ? "--"
                    : error
                      ? "--"
                      : (stat.value ?? 0).toLocaleString()}
                </h2>

                <div className="mt-3 flex flex-wrap items-center gap-1 text-sm">
                  <TrendingUp
                    size={14}
                    className="shrink-0 text-brand-500"
                  />

                  <span className="font-bold text-brand-600">
                    {loading || error
                      ? "--"
                      : formatGrowth(stat.growth)}
                  </span>

                  <span className="text-xs text-slate-500">
                    vs. last week
                  </span>
                </div>
              </div>

              <div className="ml-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
                <Icon size={20} />
              </div>
            </div>
          );
        })}
      </div>

      {/* API Error */}
      {error && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          {error}
        </div>
      )}

      {/* Dashboard */}
      {activeTab === "Dashboard" && (
        <>
          {/* Analytics */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <PlatformChart
              data={dashboardData?.monthlyGrowth || []}
              loading={loading}
            />

            <UserDistributionChart
              data={dashboardData?.userDistribution || []}
              loading={loading}
            />
          </div>

          {/* Manage Accounts */}
          <ManageAccounts mode="recent" />

          {/* Reports & Complaints: Last 24 Hours */}
          <RecentComplaints />

          {/* Company Verification */}
          <CompanyVerification recentOnly />
        </>
      )}

      {/* Analytics */}
      {activeTab === "Analytics" && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <PlatformChart
            data={dashboardData?.monthlyGrowth || []}
            loading={loading}
          />

          <UserDistributionChart
            data={dashboardData?.userDistribution || []}
            loading={loading}
          />
        </div>
      )}

      {/* Settings */}
      {activeTab === "Settings" && (
        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-soft">
          <h3 className="text-lg font-bold text-slate-900">
            Settings
          </h3>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            Admin settings will be added here later.
          </p>
        </div>
      )}
    </DashboardLayout>
  );
}
