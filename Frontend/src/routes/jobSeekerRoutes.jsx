import { lazy, Suspense } from "react";
import { Route } from "react-router-dom";
import JobSeekerLayout from "../layout/JobSeekerLayout";
import RequireRole from "./RequireRole";
import { JOB_SEEKER_JOBS_PATH } from "../utils/jobSeekerNavigation";

// This module exports route configuration as well as lazy page components.
/* eslint-disable react-refresh/only-export-components */
const JobSeekerDashboard = lazy(() => import("../pages/JobSeekerDashboard"));
const JobSeekerProfileForm = lazy(() => import("../pages/JobSeekerProfileForm"));
const JobSeekerSkillsForm = lazy(() => import("../pages/JobSeekerSkillsForm"));
const JobSeekerProfilePage = lazy(() => import("../pages/JobSeekerProfilePage"));
const JobSeekerPublicProfile = lazy(() => import("../pages/JobSeekerProfilePage"));
const BrowseJobs = lazy(() => import("../pages/BrowseJobs"));
const CareerRoadmap = lazy(() => import("../pages/CareerRoadmap"));
const JobSeekerApplication = lazy(() => import("../pages/JobSeekerApplication"));
const ReportsComplaints = lazy(() => import("../pages/ReportsComplaints"));

function RouteFallback() {
  return (
    <div className="space-y-4">
      <div className="h-28 animate-pulse rounded-2xl border border-stone-200 bg-white" />
      <div className="h-64 animate-pulse rounded-3xl border border-stone-200 bg-white" />
    </div>
  );
}

const withSuspense = (Component, props = {}) => (
  <Suspense fallback={<RouteFallback />}>
    <Component {...props} />
  </Suspense>
);

export const JOB_SEEKER_PATHS = {
  root: "/jobseekerdashboard",
  profile: "/jobseekerdashboard/profile",
  skills: "/jobseekerdashboard/skills",
  resume: "/jobseekerdashboard/resume",
  jobs: JOB_SEEKER_JOBS_PATH,
  roadmap: "/jobseekerdashboard/roadmap",
  applications: "/jobseekerdashboard/applications",
  reportsComplaints: "/jobseekerdashboard/reports-complaints",
  publicProfile: "/jobseeker/public-profile",
};

export const jobSeekerRoutes = (
  <Route
    path={JOB_SEEKER_PATHS.root}
    element={
      <RequireRole roles={["jobseeker"]}>
        <JobSeekerLayout />
      </RequireRole>
    }
  >
    <Route index element={withSuspense(JobSeekerDashboard)} />
    <Route path="profile" element={withSuspense(JobSeekerProfileForm)} />
    <Route path="skills" element={withSuspense(JobSeekerSkillsForm)} />
    <Route path="resume" element={withSuspense(JobSeekerProfilePage)} />
    <Route
      path="jobs"
      element={withSuspense(BrowseJobs, { embedded: true })}
    />
    <Route path="roadmap" element={withSuspense(CareerRoadmap)} />
    <Route path="applications" element={withSuspense(JobSeekerApplication)} />
    <Route path="reports-complaints" element={withSuspense(ReportsComplaints)} />
  </Route>
);

export const publicJobRoutes = (
  <Route path="/jobs" element={withSuspense(BrowseJobs)} />
);

export const jobSeekerStandaloneRoutes = (
  <Route
    path={JOB_SEEKER_PATHS.publicProfile}
    element={withSuspense(JobSeekerPublicProfile)}
  />
);