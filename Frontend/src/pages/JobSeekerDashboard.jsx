import { useOutletContext } from "react-router-dom";
import ApplicationStatus from "../components/ApplicationStatus";
import {
  AiSkillSuggestionsCard,
  LearningRoadmapCard,
} from "../components/AiSkillsSuggestionsCard";
import SkillProofCard from "../components/SkillProofCard";
import RecommendedJobs from "../components/RecommendedJobs";
import {
  UserRound,
  User,
  CalendarCheck,
  Map,
  ShieldCheck,
  Send,
  Sparkles,
} from "lucide-react";
import { JOB_SEEKER_JOBS_PATH } from "../utils/jobSeekerNavigation";

const DASHBOARD_ROUTES = {
  Dashboard: "/jobseekerdashboard",
  "My Profile": "/jobseekerdashboard/profile",
  "My Skills": "/jobseekerdashboard/skills",
  "Find Jobs": JOB_SEEKER_JOBS_PATH,
  "My Applications": "/jobseekerdashboard/applications",
  Interviews: "/jobseekerdashboard/interviews",
  "Career Roadmap": "/jobseekerdashboard/roadmap",
  Settings: "/jobseekerdashboard/settings",
};

function getBannerType(data) {
  if (data.pendingInvitations > 0) return "RESPOND_INVITATION";
  if ((data.profileStrength ?? 0) < 100) return "COMPLETE_PROFILE";
  if (!data.hasRoadmap) return "GENERATE_ROADMAP";
  return "BROWSE_JOBS";
}

const bannerConfig = {
  RESPOND_INVITATION: {
    title: "Respond to Your Invitation",
    badge: "ACTION NEEDED",
    description:
      "An employer has invited you for an interview. Respond soon to confirm your slot.",
    buttonLabel: "Review Invitation",
    icon: CalendarCheck,
    link: "Interviews",
  },
  COMPLETE_PROFILE: {
    title: "Complete Your Profile",
    badge: "PROFILE",
    description:
      "Add your details and skills so employers can find and trust you.",
    buttonLabel: "Complete Profile",
    icon: User,
    link: "My Profile",
  },
  GENERATE_ROADMAP: {
    title: "Plan Your Career Path",
    badge: "NEW",
    description:
      "Get a personalized roadmap of the skills you need for your target job.",
    buttonLabel: "Generate Roadmap",
    icon: Map,
    link: "Career Roadmap",
  },
  BROWSE_JOBS: {
    title: "Explore Matching Jobs",
    badge: "AI MATCH",
    description: "Jobs matching your verified skills are waiting for you.",
    buttonLabel: "Browse Jobs",
    icon: Sparkles,
    link: "Find Jobs",
  },
};

function DynamicBanner({ data, onNavigate }) {
  const bannerType = getBannerType(data);
  const banner = bannerConfig[bannerType];
  const Icon = banner.icon;

  return (
    <section className="flex flex-col justify-between gap-4 rounded-2xl border border-stone-200 border-l-4 border-l-brand-500 bg-white p-5 shadow-soft transition hover:border-brand-200 hover:border-l-brand-500 md:flex-row md:items-center md:p-6">
      <div className="flex items-start gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-500">
          <Icon size={24} />
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-bold text-slate-900">{banner.title}</h2>
            <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold uppercase text-amber-800">
              {data.profileStrength === 0 && bannerType === "COMPLETE_PROFILE"
                ? "GET STARTED"
                : banner.badge}
            </span>
          </div>

          <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
            {banner.description}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onNavigate(banner.link)}
        className="shrink-0 rounded-xl bg-brand-500 px-5 py-3 text-sm font-bold text-white transition hover:bg-brand-600"
      >
        {banner.buttonLabel}
      </button>
    </section>
  );
}

function StatsCard({ title, value, note, icon: Icon, onClick, progress }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-between rounded-2xl border border-stone-200 border-l-4 border-l-brand-500 bg-white p-5 text-left transition hover:border-brand-200 hover:border-l-brand-500 hover:shadow-soft"
    >
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
          {title}
        </p>
        <h2 className="mt-2 text-2xl font-extrabold text-slate-900">{value}</h2>

        {typeof progress === "number" && (
          <div className="mt-2 h-1.5 w-full max-w-36 overflow-hidden rounded-full bg-stone-100">
            <div
              className="h-full rounded-full bg-[#DC4A1F] transition-all duration-500"
              style={{ width: `${Math.min(Math.max(progress, 0), 100)}%` }}
            />
          </div>
        )}

        <p className="mt-1.5 text-xs font-medium text-slate-500">{note}</p>
      </div>

      <div className="ml-3 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-500">
        <Icon size={23} />
      </div>
    </button>
  );
}

export default function JobSeekerDashboard({
  user: propUser,
  onNavigate: propOnNavigate,
}) {
  const outlet = useOutletContext() || {};
  const data = propUser || outlet.user || {};
  const rawNavigate = propOnNavigate || outlet.onNavigate;
  const onApplyJob = outlet.onApplyJob;

  const onNavigate = (target, params) => {
    if (!target) return;
    const resolved =
      typeof target === "string" && !target.startsWith("/")
        ? DASHBOARD_ROUTES[target] || target
        : target;

    if (typeof rawNavigate === "function") {
      rawNavigate(resolved, params);
    }
  };

  const displayName = data.name || "there";
  const welcomeTitle = data.isFirstLogin
    ? `Welcome, ${displayName}`
    : `Welcome back, ${displayName}`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
          {welcomeTitle}
        </h1>
        <p className="mt-1 text-sm leading-6 text-slate-500">
          Let&apos;s turn your skills into opportunities.
        </p>
      </div>

      <DynamicBanner data={data} onNavigate={onNavigate} />

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatsCard
          title="Profile Strength"
          value={`${data.profileStrength ?? 0}%`}
          note={
            data.profileStrength === 100
              ? "Profile complete"
              : data.profileStrength === 0
                ? "Complete your profile"
                : "Add evidence to reach 100%"
          }
          icon={UserRound}
          progress={data.profileStrength}
          onClick={() => onNavigate("My Profile")}
        />

        <StatsCard
          title="Verified Skills"
          value={`${data.verifiedSkills ?? 0} / ${data.totalSkills ?? 0}`}
          note={
            data.verifiedSkills === 0 ? "Add your first proof" : "Keep adding proof"
          }
          icon={ShieldCheck}
          onClick={() => onNavigate("My Skills")}
        />

        <StatsCard
          title="Applications Sent"
          value={data.totalApplications ?? 0}
          note={
            data.totalApplications === 0
              ? "Browse jobs"
              : `${data.underReview ?? 0} under review`
          }
          icon={Send}
          onClick={() => onNavigate("My Applications")}
        />

        <StatsCard
          title="Interview Invitations"
          value={data.pendingInvitations ?? 0}
          note={
            data.pendingInvitations === 0 && data.upcomingInterviews === 0
              ? "Apply to get noticed"
              : `${data.upcomingInterviews ?? 0} upcoming`
          }
          icon={CalendarCheck}
          onClick={() => onNavigate("Interviews")}
        />
      </section>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
        <div className="order-2 space-y-5 lg:order-1 lg:col-span-2">
          <RecommendedJobs
            user={data}
            jobs={data.recommendedJobs || []}
            onNavigate={onNavigate}
            onApplyJob={onApplyJob}
          />
          <AiSkillSuggestionsCard user={data} onNavigate={onNavigate} />
        </div>

        <div className="order-1 space-y-5 lg:order-2 lg:col-span-1">
          <ApplicationStatus
            userApplications={data.applications || []}
            onNavigate={onNavigate}
          />
          <LearningRoadmapCard user={data} onNavigate={onNavigate} />
          <SkillProofCard
            skills={data?.skillProofs || []}
            onNavigate={onNavigate}
          />
        </div>
      </div>
    </div>
  );
}