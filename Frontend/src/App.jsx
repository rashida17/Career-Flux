
import { BrowserRouter, Routes, Route, useParams } from "react-router-dom";

import Home from "./pages/Home";
import Login from "./pages/Login";
import SignUp from "./pages/SignUp";
import AdminDashboard from "./pages/AdminDashboard";
import EmployerDashboard from "./pages/EmployerDashboard";

import Header from "./components/Header";
import Footer from "./components/Footer";

import ManageAccountsPage from "./pages/ManageAccountsPage";
import AdminCompanyVerification from "./pages/AdminCompanyVerification";
import CompanyProfile from "./pages/CompanyProfile";

import {
  jobSeekerRoutes,
  jobSeekerStandaloneRoutes,
} from "./routes/jobSeekerRoutes";

function PublicCompanyProfileRoute() {
  const { companyId } = useParams();

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <CompanyProfile companyId={companyId} />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="flex min-h-screen flex-col">
        <Header />

        <main className="flex flex-1 flex-col">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<SignUp />} />

            {/* Admin */}
            <Route path="/admin" element={<AdminDashboard />} />

            <Route
              path="/admin/manage-accounts"
              element={<ManageAccountsPage />}
            />

            <Route
              path="/admin/company-verification"
              element={<AdminCompanyVerification />}
            />

            {/* Employer */}
            <Route
              path="/employerdashboard"
              element={<EmployerDashboard />}
            />

            <Route
              path="/employer"
              element={<EmployerDashboard />}
            />

            <Route
              path="/employerdashboard/employer-profile"
              element={<EmployerDashboard />}
            />

            <Route
              path="/employerdashboard/company-profile"
              element={<EmployerDashboard />}
            />

            <Route
              path="/employerdashboard/company-public-profile"
              element={<EmployerDashboard />}
            />

            {/* Employer company profile with sidebar */}
            <Route
              path="/employerdashboard/company/:companyId"
              element={<EmployerDashboard />}
            />

            <Route
              path="/employerdashboard/verification"
              element={<EmployerDashboard />}
            />

            <Route
              path="/employerdashboard/post-job"
              element={<EmployerDashboard />}
            />

            <Route
              path="/employerdashboard/my-posted-jobs"
              element={<EmployerDashboard />}
            />

            <Route
              path="/employerdashboard/all-applications"
              element={<EmployerDashboard />}
            />

            <Route
              path="/employerdashboard/search-candidates"
              element={<EmployerDashboard />}
            />

            <Route
              path="/employerdashboard/reports-complaints"
              element={<EmployerDashboard />}
            />

            <Route
              path="/post-job"
              element={<EmployerDashboard initialTab="Post a Job" />}
            />

            <Route
              path="/reports-complaints"
              element={
                <EmployerDashboard initialTab="Reports & Complaints" />
              }
            />

            {/* Public company profile without employer sidebar */}
            <Route
              path="/company/:companyId"
              element={<PublicCompanyProfileRoute />}
            />

            {/* Job Seeker */}
            {jobSeekerRoutes}
            {jobSeekerStandaloneRoutes}
          </Routes>
        </main>

        <Footer />
      </div>
    </BrowserRouter>
  );
}
