
import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import DashboardLayout from "../components/DashboardLayout";
import DashboardOverview from "../components/DashboardOverview";
import ApplicantCard from "../components/ApplicantCard";
import EmployerProfileForm from "./EmployerProfileForm";
import CompanyProfileForm from "./CompanyProfileForm";
import CompanyVerificationForm from "./CompanyVerificationForm";
import CompanyProfile from "./CompanyProfile";
import PostJob from "./PostJob";
import ReportsComplaints from "./ReportsComplaints";
import MyPostedJobs from "./MyPostedJobs";
import AllApplications from "./AllApplications";
import SearchCandidates from "./SearchCandidate";
import JobSeekerProfilePage from "./JobSeekerProfilePage";
import LiveCount from "../components/LiveCount";

import {
  getCompanyProfile,
  saveCompanyProfile,
  getEmployerProfile,
  saveEmployerProfile,
} from "../api/profile";

import { getMyVerification, submitVerification } from "../api/verification";

import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  FileCheck2,
  FolderOpen,
  LayoutDashboard,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Users,
  UserRound,
} from "lucide-react";

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
} from "chart.js";

import { Line } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip
);

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

// SIDEBAR ITEMS
const navigationItems = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Employer Profile", icon: UserRound },
  { label: "Company Profile", icon: Building2 },
  { label: "Verification", icon: ShieldCheck },
  { label: "Post a Job", icon: Plus },
  { label: "My Posted Jobs", icon: BriefcaseBusiness },
  { label: "All Applications", icon: Users },
  { label: "Search Candidates", icon: Search },
  { label: "Reports & Complaints", icon: FileCheck2 },
];

const employerRoutes = {
  Dashboard: "/employerdashboard",
  "Employer Profile": "/employerdashboard/employer-profile",
  "Company Profile": "/employerdashboard/company-profile",
  "Company Public Profile": "/employerdashboard/company-public-profile",
  Verification: "/employerdashboard/verification",
  "Post a Job": "/employerdashboard/post-job",
  "My Posted Jobs": "/employerdashboard/my-posted-jobs",
  "All Applications": "/employerdashboard/all-applications",
  "Search Candidates": "/employerdashboard/search-candidates",
  "Reports & Complaints": "/employerdashboard/reports-complaints",
};

const employerTabsByPath = Object.fromEntries(
  Object.entries(employerRoutes).map(([tab, path]) => [path, tab])
);

// SECTION HEADING
function SectionHeading({ title, subtitle, children }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-lg font-bold text-slate-900">{title}</h2>
        {subtitle && (
          <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
        )}
      </div>
      {children}
    </div>
  );
}

// STEP ITEM
function Step({ number, title, description, last = false }) {
  return (
    <div className="relative flex gap-3">
      {!last && (
        <div className="absolute bottom-0 left-[15px] top-9 w-px bg-stone-200" />
      )}

      <div className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-brand-200 bg-brand-50 text-xs font-bold text-brand-600">
        {number}
      </div>

      <div className="min-w-0 pb-5">
        <h3 className="text-sm font-bold text-slate-800">{title}</h3>
        <p className="mt-1 text-xs leading-5 text-slate-500">
          {description}
        </p>
      </div>
    </div>
  );
}

// APPLICATIONS LINE CHART
function ApplicationsChart({ applications = [] }) {
  const dayLabels = [];
  const dayCounts = [];

  for (let offset = 6; offset >= 0; offset -= 1) {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - offset);

    const nextDate = new Date(date);
    nextDate.setDate(nextDate.getDate() + 1);

    dayLabels.push(
      date.toLocaleDateString("en-US", { weekday: "short" })
    );

    dayCounts.push(
      applications.filter((application) => {
        const appliedAt = new Date(
          application.appliedAt || application.appliedOn
        );

        return (
          !Number.isNaN(appliedAt.getTime()) &&
          appliedAt >= date &&
          appliedAt < nextDate
        );
      }).length
    );
  }

  const chartData = {
    labels: dayLabels,
    datasets: [
      {
        label: "Applications",
        data: dayCounts,
        borderColor: "#c84b31",
        backgroundColor: "rgba(200, 75, 49, 0.12)",
        fill: true,
        tension: 0.38,
        borderWidth: 3,
        pointRadius: 4,
        pointHoverRadius: 6,
        pointBackgroundColor: "#FFFFFF",
        pointBorderColor: "#c84b31",
        pointBorderWidth: 2,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (context) => `${context.parsed.y} applicants`,
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: "#64748B" },
      },
      y: {
        beginAtZero: true,
        suggestedMax: Math.max(5, ...dayCounts),
        ticks: { precision: 0, color: "#64748B" },
        grid: { color: "#F1F5F9" },
      },
    },
  };

  return (
    <div className="h-64 w-full">
      <Line data={chartData} options={chartOptions} />
    </div>
  );
}

function HiringFunnelCard({ applications = [] }) {
  const appliedCount = applications.length;

  const shortlistedCount = applications.filter((application) =>
    ["Shortlisted", "Accepted", "Hired"].includes(application.status)
  ).length;

  const hiredCount = applications.filter((application) =>
    ["Accepted", "Hired"].includes(application.status)
  ).length;

  const percentage = (count) =>
    appliedCount === 0 ? 0 : Math.round((count / appliedCount) * 100);

  const stages = [
    {
      label: "Applied",
      count: appliedCount,
      percentage: appliedCount ? 100 : 0,
      barColor: "bg-brand-500",
    },
    {
      label: "Shortlisted",
      count: shortlistedCount,
      percentage: percentage(shortlistedCount),
      barColor: "bg-[#D66C58]",
    },
    {
      label: "Hired",
      count: hiredCount,
      percentage: percentage(hiredCount),
      barColor: "bg-emerald-500",
    },
  ];

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-6">
      <div className="mb-7 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-slate-900">
            Hiring Funnel Breakdown
          </h3>
          <p className="mt-2 text-sm text-slate-500">
            Conversion stages across open positions
          </p>
        </div>

        <span className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm font-medium text-slate-700">
          Hiring Funnel
        </span>
      </div>

      <div className="space-y-5">
        {stages.map((stage) => (
          <div key={stage.label}>
            <div className="mb-1.5 flex items-center justify-between gap-3">
              <span className="text-sm font-semibold text-slate-700">
                {stage.label}
              </span>

              <span className="text-sm font-bold tabular-nums text-slate-900">
                {stage.count}
                {stage.label !== "Applied" && (
                  <span className="ml-1">({stage.percentage}%)</span>
                )}
              </span>
            </div>

            <div className="h-4 overflow-hidden rounded-full bg-stone-100">
              <div
                className={`h-full rounded-full ${stage.barColor}`}
                style={{ width: `${stage.percentage}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// CANDIDATE INVITATION GUIDE
function CandidateInvitationGuide() {
  return (
    <section className="flex h-full flex-col rounded-2xl border border-stone-200 bg-white p-6">
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
          <Send size={21} />
        </div>

        <div>
          <h2 className="text-base font-bold text-slate-900">
            How candidate invitations work
          </h2>
          <p className="mt-1 text-sm leading-5 text-slate-500">
            Connect with relevant candidates through CareerFlux.
          </p>
        </div>
      </div>

      <div className="mt-6 flex-1">
        <Step
          number="1"
          title="Search for candidates"
          description="Explore candidate profiles and review their listed skills and experience."
        />

        <Step
          number="2"
          title="Send an invitation"
          description="Notify a suitable candidate about an opportunity at your company."
        />

        <Step
          number="3"
          title="Candidate responds"
          description="The candidate can review the opportunity and choose whether to apply."
        />

        <Step
          number="4"
          title="Continue the hiring process"
          description="Review the application and invite suitable applicants for an interview."
          last
        />
      </div>

      <div className="mt-2 rounded-xl bg-brand-50 p-3">
        <p className="text-xs leading-5 text-slate-600">
          <span className="font-bold text-brand-700">Remember: </span>
          An invitation is not a job application or a guarantee of hiring.
        </p>
      </div>
    </section>
  );
}

// VERIFICATION GUIDE
function VerificationGuide() {
  return (
    <section className="flex h-full flex-col rounded-2xl border border-stone-200 bg-white p-6">
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
          <ShieldCheck size={22} />
        </div>

        <div>
          <h2 className="text-base font-bold text-slate-900">
            How company verification works
          </h2>
          <p className="mt-1 text-sm leading-5 text-slate-500">
            Learn how employers can build trust with job seekers.
          </p>
        </div>
      </div>

      <div className="mt-6 flex-1">
        <Step
          number="1"
          title="Submit company details"
          description="Provide the requested company information and supporting documents, where applicable."
        />

        <Step
          number="2"
          title="Admin reviews the submission"
          description="The CareerFlux admin reviews the submitted details before making a decision."
        />

        <Step
          number="3"
          title="Receive a decision"
          description="Your verification request can be approved or rejected after review."
        />

        <Step
          number="4"
          title="Display your verified badge"
          description="Approved employers can display a verified badge on their company profile."
          last
        />
      </div>

      <div className="mt-2 rounded-xl bg-brand-50 p-3">
        <p className="text-xs leading-5 text-slate-600">
          <span className="font-bold text-brand-700">Remember: </span>
          Verification is optional. Employers can use the platform without a verified badge.
        </p>
      </div>
    </section>
  );
}

// WEEKLY CHANGE HELPER
function getWeeklyChange(applications) {
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;

  const inRange = (app, from, to) => {
    const t = new Date(app.appliedAt || app.appliedOn).getTime();
    return !Number.isNaN(t) && t >= from && t < to;
  };

  const thisWeek = applications.filter((a) =>
    inRange(a, now - 7 * day, now)
  ).length;

  const lastWeek = applications.filter((a) =>
    inRange(a, now - 14 * day, now - 7 * day)
  ).length;

  if (lastWeek === 0) {
    return {
      label: thisWeek > 0 ? "New this week" : "No change",
      positive: thisWeek > 0,
    };
  }

  const pct = Math.round(((thisWeek - lastWeek) / lastWeek) * 100);

  return {
    label: `${pct >= 0 ? "+" : ""}${pct}% vs last week`,
    positive: pct >= 0,
  };
}

// MAIN EMPLOYER DASHBOARD
export default function EmployerDashboard({ initialTab = "Dashboard" }) {
  const location = useLocation();
  const navigate = useNavigate();

  // Read dynamic company ID from employer company profile route
  const { companyId } = useParams();

  const [postedJobs, setPostedJobs] = useState([]);
  const [applicants, setApplicants] = useState([]);
  const [applicationsLoading, setApplicationsLoading] = useState(true);
  const [invitations, setInvitations] = useState([]);
  const [notice, setNotice] = useState("");
  const [acceptedInvitationApplications, setAcceptedInvitationApplications] = useState(null);

  // Selected job being edited
  const [editingJob, setEditingJob] = useState(null);

  // PROFILE STATES
  const [employerProfile, setEmployerProfile] = useState({});
  const [companyProfile, setCompanyProfile] = useState({});
  const [companyWebsite, setCompanyWebsite] = useState("");
  const [profilesLoaded, setProfilesLoaded] = useState(false);

  const [employerProfileComplete, setEmployerProfileComplete] = useState(false);
  const [companyProfileComplete, setCompanyProfileComplete] = useState(false);
  const [verificationStatus, setVerificationStatus] = useState("none");
  const [verificationReason, setVerificationReason] = useState("");

  const completedProfileSections = [
    employerProfileComplete,
    companyProfileComplete,
    verificationStatus === "pending" || verificationStatus === "verified",
  ];

  const normalizedPath =
    location.pathname.length > 1 && location.pathname.endsWith("/")
      ? location.pathname.slice(0, -1)
      : location.pathname;

  const routeAliases = {
    "/post-job": "Post a Job",
    "/reports-complaints": "Reports & Complaints",
  };

  // Detect dynamic employer company profile route
  const activeTab =
    (normalizedPath.startsWith("/employerdashboard/company/")
      ? "Company Public Profile"
      : normalizedPath === "/employerdashboard/jobseeker-profile"
        ? "Job Seeker Profile"
      : employerTabsByPath[normalizedPath]) ||
    routeAliases[normalizedPath] ||
    initialTab;

  const handleNavigate = (tab) => {
    if (!tab) return;

    if (activeTab === tab) return;

    if (tab === "Post a Job") setEditingJob(null);

    const destination = employerRoutes[tab];

    if (destination) {
      navigate(destination);
    }
  };

  // LOAD EMPLOYER AND COMPANY PROFILES
  useEffect(() => {
    let alive = true;

    Promise.all([
      getEmployerProfile(),
      getCompanyProfile(),
      getMyVerification().catch(() => null),
    ])
      .then(([emp, comp, ver]) => {
        if (!alive) return;

        if (emp) {
          setEmployerProfile(emp);
          setEmployerProfileComplete(true);
        }

        if (comp) {
          setCompanyProfile(comp);
          setCompanyWebsite(comp.website || "");
          setCompanyProfileComplete(true);
        }

        if (ver) {
          setVerificationStatus(ver.status);
          setVerificationReason(ver.rejectionReason || "");
        }
      })
      .catch((err) => setNotice(err.message))
      .finally(() => alive && setProfilesLoaded(true));

    return () => {
      alive = false;
    };
  }, []);

  // LOAD EMPLOYER APPLICATIONS
  useEffect(() => {
    let alive = true;

    const fetchApplications = async () => {
      try {
        setApplicationsLoading(true);

        const token =
          localStorage.getItem("careerFluxToken") ||
          sessionStorage.getItem("careerFluxToken");

        if (!token) {
          throw new Error("Your session has expired. Please sign in again.");
        }

        const response = await fetch(`${API}/api/applications/employer`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load applications.");
        }

        if (alive) {
          setApplicants(data.applications || []);
        }
      } catch (error) {
        console.error("Fetch Applications Error:", error);

        if (alive) {
          setNotice(error.message || "Unable to load applications.");
        }
      } finally {
        if (alive) {
          setApplicationsLoading(false);
        }
      }
    };

    fetchApplications();

    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;

    const token = localStorage.getItem("careerFluxToken");

    if (!token) {
      return () => {
        alive = false;
      };
    }

    const loadDashboardData = async () => {
      try {
        const [jobsResponse, invitationsResponse] = await Promise.all([
          fetch(`${API}/api/jobs/my-jobs`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch(`${API}/api/employer/invitations`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);
        const [jobsData, invitationsData] = await Promise.all([
          jobsResponse.json(),
          invitationsResponse.json(),
        ]);

        if (!jobsResponse.ok) {
          throw new Error(jobsData.message || "Unable to load posted jobs.");
        }
        if (!invitationsResponse.ok) {
          throw new Error(invitationsData.message || "Unable to load invitations.");
        }
        if (!alive) return;

        setPostedJobs(jobsData.jobs || []);
        setInvitations(invitationsData.invitations || []);
        setAcceptedInvitationApplications(
          Number.isFinite(Number(invitationsData.acceptedApplications))
            ? Number(invitationsData.acceptedApplications)
            : null,
        );
      } catch (error) {
        if (alive) setNotice(error.message);
      }
    };

    loadDashboardData();
    const refreshTimer = setInterval(loadDashboardData, 30000);
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") loadDashboardData();
    };
    document.addEventListener("visibilitychange", refreshWhenVisible);

    return () => {
      alive = false;
      clearInterval(refreshTimer);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, []);

  // AUTO DISMISS NOTICE
  useEffect(() => {
    if (!notice) return undefined;

    const timer = setTimeout(() => setNotice(""), 2800);

    return () => clearTimeout(timer);
  }, [notice]);

  // CREATE NEW JOB
  const handlePostJob = (jobDetails) => {
    const newJob = {
      ...jobDetails,
      id: Date.now(),
      status: "Active",
      postedOn: new Date().toISOString().slice(0, 10),
    };

    setPostedJobs((current) => [newJob, ...current]);

    setNotice("Your job has been posted successfully.");
    handleNavigate("My Posted Jobs");
  };

  // NAVIGATE TO EDIT SELECTED JOB
  const handleEditJob = (job) => {
    if (!job?._id) {
      setNotice("Unable to edit this job. Job ID is missing.");
      return;
    }

    setEditingJob(job);
    navigate(employerRoutes["Post a Job"]);
  };

  // UPDATE EXISTING JOB
  const handleUpdateJob = (updatedJob) => {
    if (!updatedJob?._id) {
      setNotice("Job update response is invalid.");
      return;
    }

    setPostedJobs((current) =>
      current.map((job) =>
        String(job._id) === String(updatedJob._id)
          ? { ...job, ...updatedJob }
          : job
      )
    );

    setEditingJob(null);
    setNotice("Job details updated successfully.");

    // Redirect employer to My Posted Jobs after successful update
    handleNavigate("My Posted Jobs");
  };

  // UPDATE APPLICATION STATUS
  const handleApplicantStatusChange = async (selectedApplicant, newStatus) => {
    try {
      const token = localStorage.getItem("careerFluxToken");

      if (!token) {
        throw new Error("Your session has expired. Please sign in again.");
      }

      const response = await fetch(
        `${API}/api/applications/${selectedApplicant.id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status: newStatus }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update application status.");
      }

      setApplicants((currentApplicants) =>
        currentApplicants.map((applicant) =>
          applicant.id === selectedApplicant.id
            ? { ...applicant, status: data.application.status }
            : applicant
        )
      );

      setNotice(data.message || "Application status updated successfully.");

      return true;
    } catch (error) {
      console.error("Update Application Error:", error);

      setNotice(error.message || "Unable to update application status.");

      return false;
    }
  };

  // SAVE EMPLOYER PROFILE
  const handleProfileSave = async (values) => {
    try {
      const saved = await saveEmployerProfile(values);
      setEmployerProfile(saved);
      return saved;
    } catch (err) {
      setNotice(err.message);
      return false;
    }
  };

  // SAVE COMPANY PROFILE
  const handleCompanySave = async (values) => {
    try {
      const saved = await saveCompanyProfile(values);

      setCompanyProfile(saved);
      setCompanyWebsite(saved.website || "");

      return saved;
    } catch (err) {
      setNotice(err.message);
      return false;
    }
  };

  // SUBMIT VERIFICATION
  const handleVerificationSubmit = async ({ website, document }) => {
    try {
      await submitVerification({ website, document });

      setVerificationStatus("pending");
      setVerificationReason("");

      setNotice("Verification request submitted. We will review it shortly.");

      return true;
    } catch (err) {
      setNotice(err.message);
      return false;
    }
  };

  const employerName =
    employerProfile.fullName ||
    employerProfile.name ||
    companyProfile.companyName ||
    companyProfile.name ||
    "Employer";

  const openJobs = postedJobs.filter((job) =>
    job.status ? ["open", "Active", "active"].includes(job.status) : true
  ).length;

  const activePostedJobs = postedJobs.filter((job) =>
    ["open", "Active", "active"].includes(job.status)
  ).length;

  const closedPostedJobs = postedJobs.length - activePostedJobs;

  const acceptedInvitations =
    acceptedInvitationApplications ??
    invitations.filter(
      (invitation) => String(invitation.status || "").trim().toLowerCase() === "accepted",
    ).length;

  const employerStats = [
    {
      title: "Total Open Jobs",
      value: String(openJobs),
      note: `${postedJobs.length} jobs posted in total`,
      icon: BriefcaseBusiness,
    },
    {
      title: "Total Applications",
      value: String(applicants.length),
      note: `${applicants.filter((applicant) => applicant.status === "New").length} new applications`,
      icon: Users,
    },
    {
      title: "Total Candidate Invites",
      value: String(invitations.length),
      note: `${acceptedInvitations} accepted`,
      icon: Send,
    },
    {
      title: "Total Posted Jobs",
      value: String(postedJobs.length),
      note: `${activePostedJobs} active · ${closedPostedJobs} closed`,
      icon: FolderOpen,
    },
  ];

  const verificationBadge =
    {
      none: "Not submitted",
      pending: "In review",
      verified: "Verified",
      rejected: "Rejected",
    }[verificationStatus] || "Not submitted";

  return (
    <DashboardLayout
      navigationItems={navigationItems}
      activeTab={activeTab}
      onNavigate={handleNavigate}
      workspaceLabel="Employer Workspace"
      menuTitle="Employer Menu"
      welcomeTitle={
        activeTab === "Dashboard"
          ? `Welcome Back, ${employerName}`
          : undefined
      }
      welcomeSubtitle={
        activeTab === "Dashboard"
          ? "Manage jobs, applications, and candidate suggestions in one place."
          : undefined
      }
    >
      {/* ACTION FEEDBACK */}
{notice && (
  <div
    role="status"
    className="fixed bottom-5 right-5 z-[99999] flex items-center gap-2 rounded-xl bg-brand-800 px-4 py-3 text-xs text-white shadow-floating"
  >
    <CheckCircle2 size={15} className="text-brand-200" />
    <span>{notice}</span>
  </div>
)}
      {(activeTab === "Employer Profile" ||
        activeTab === "Company Profile") &&
        !profilesLoaded && (
          <p className="py-16 text-center text-sm text-slate-500">
            Loading your profile...
          </p>
        )}

      {/* EMPLOYER PROFILE */}
      {activeTab === "Employer Profile" && profilesLoaded && (
        <EmployerProfileForm
          initialValues={employerProfile}
          onSave={handleProfileSave}
          onNext={() => handleNavigate("Company Profile")}
          completedSections={completedProfileSections}
          onCompletionChange={setEmployerProfileComplete}
        />
      )}

      {/* COMPANY PROFILE */}
      {activeTab === "Company Profile" && profilesLoaded && (
        <CompanyProfileForm
          initialValues={companyProfile}
          onSave={handleCompanySave}
          onNext={() => handleNavigate("Verification")}
          onViewProfile={() =>
            navigate(employerRoutes["Company Public Profile"], {
              state: {
                from: {
                  pathname: location.pathname,
                  label: "Company Profile",
                },
              },
            })
          }
          completedSections={completedProfileSections}
          onCompletionChange={setCompanyProfileComplete}
        />
      )}

      {/* COMPANY PUBLIC PROFILE */}
      {activeTab === "Company Public Profile" && (
        <div className="space-y-4">
          {(companyId || companyProfile.id || companyProfile._id) ? (
            <CompanyProfile
              companyId={companyId || companyProfile.id || companyProfile._id}
              backTo={location.state?.from?.pathname}
              backLabel={
                location.state?.from?.label
                  ? `Back to ${location.state.from.label}`
                  : "Back"
              }
            />
          ) : (
            <p className="py-16 text-center text-sm text-slate-500">
              Save your company profile first.
            </p>
          )}
        </div>
      )}

      {/* VERIFICATION */}
      {activeTab === "Verification" && (
        <CompanyVerificationForm
          initialWebsite={companyWebsite}
          status={verificationStatus}
          rejectionReason={verificationReason}
          completedSections={completedProfileSections}
          onSubmit={handleVerificationSubmit}
          onBack={() => handleNavigate("Company Profile")}
        />
      )}

      {/* POST JOB / EDIT JOB */}
      {activeTab === "Post a Job" && (
        <PostJob
          key={editingJob?._id || "new-job"}
          job={editingJob}
          isEditMode={Boolean(editingJob)}
          onPostJob={handlePostJob}
          onUpdateJob={handleUpdateJob}
        />
      )}

      {/* REPORTS AND COMPLAINTS */}
      {activeTab === "Reports & Complaints" && (
        <ReportsComplaints />
      )}

      {/* MY POSTED JOBS */}
      {activeTab === "My Posted Jobs" && (
        <MyPostedJobs
          onEdit={handleEditJob}
          onClose={(jobId) =>
            setPostedJobs((current) =>
              current.map((job) =>
                String(job._id) === String(jobId) ||
                String(job.id) === String(jobId)
                  ? { ...job, status: "Closed" }
                  : job
              )
            )
          }
        />
      )}

      {/* ALL APPLICATIONS */}
      {activeTab === "All Applications" &&
        (applicationsLoading ? (
          <p className="py-16 text-center text-sm text-slate-500">
            Loading applications...
          </p>
        ) : (
          <AllApplications
            applicants={applicants}
            onStatusChange={handleApplicantStatusChange}
          />
        ))}

      {/* SEARCH CANDIDATES */}
      {activeTab === "Search Candidates" && (
        <SearchCandidates
          onNotify={setNotice}
          onViewProfile={(candidate) => {
            if (candidate.userId) {
              navigate(`/employerdashboard/jobseeker-profile?seekerId=${encodeURIComponent(candidate.userId)}&from=search-candidates`);
            }
          }}
        />
      )}

      {activeTab === "Job Seeker Profile" && (
        <JobSeekerProfilePage isEmployerView />
      )}

      {/* DASHBOARD */}
      {activeTab === "Dashboard" && (
        <>
          <DashboardOverview
            banner={{
              icon: ShieldCheck,
              title: "Employer Legal Verification",
              badge: verificationBadge,
              description:
                "Verification is optional. Approved employers can display a verified badge to help build trust with job seekers.",
              buttonLabel: "View Verification",
              onButtonClick: () => handleNavigate("Verification"),
            }}
            stats={employerStats}
          />

          {/* APPLICATIONS CHART AND HIRING FUNNEL */}
          <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-soft sm:p-6 xl:col-span-2">
              <SectionHeading
                title="Applications received"
                subtitle="Last 7 days, across all posted jobs"
              >
                {(() => {
                  const change = getWeeklyChange(applicants);
                  const Icon = change.positive ? ArrowUpRight : ArrowDownRight;

                  return (
                    <span
                      className={`flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-bold ${
                        change.positive
                          ? "border-emerald-100 bg-emerald-50 text-emerald-700"
                          : "border-red-100 bg-red-50 text-red-700"
                      }`}
                    >
                      <Icon size={14} />
                      {change.label}
                    </span>
                  );
                })()}
              </SectionHeading>

              <div className="mt-5">
                <ApplicationsChart applications={applicants} />
              </div>
            </div>

            <HiringFunnelCard applications={applicants} />
          </section>

          {/* PLATFORM GUIDES */}
          <section className="grid grid-cols-1 items-stretch gap-6 xl:grid-cols-2">
            <CandidateInvitationGuide />
            <VerificationGuide />
          </section>

          {/* LATEST APPLICATIONS */}
          <section className="space-y-5 rounded-2xl border border-stone-200 bg-white p-5 shadow-soft sm:p-6">
            <div className="flex flex-col justify-between gap-3 border-b border-stone-100 pb-4 sm:flex-row sm:items-center">
              <SectionHeading
                title="Latest applications"
                subtitle="Review candidates who applied to your jobs"
              />

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleNavigate("All Applications")}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-brand-500 transition hover:bg-brand-50 focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  View All <ArrowRight size={16} />
                </button>
              </div>
            </div>

            <LiveCount>
              Showing {applicants.length} of {applicants.length} applications
            </LiveCount>

            {applicationsLoading ? (
              <p className="py-8 text-center text-sm text-slate-500">
                Loading applications...
              </p>
            ) : applicants.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                No applications received yet.
              </p>
            ) : (
              <div className="space-y-4">
                {applicants.slice(0, 3).map((applicant) => (
                  <ApplicantCard
                    key={applicant.id}
                    applicant={applicant}
                    onStatusChange={handleApplicantStatusChange}
                    onOpen={(selected) => {
                      if (selected.seekerId) {
                        navigate(`/employerdashboard/jobseeker-profile?seekerId=${encodeURIComponent(selected.seekerId)}&from=all-applications`);
                      }
                    }}
                  />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </DashboardLayout>
  );
}
