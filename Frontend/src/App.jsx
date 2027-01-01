
import { BrowserRouter, Routes, Route, useParams } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import RequireRole from "./routes/RequireRole";

import Home from "./pages/Home";
import Login from "./pages/Login";
import SignUp from "./pages/SignUp";
import AdminDashboard from "./pages/AdminDashboard";
import EmployerDashboard from "./pages/EmployerDashboard";

import Header from "./components/Header";
import Footer from "./components/Footer";

import ManageAccountsPage from "./pages/ManageAccountsPage";
import AdminCompanyVerification from "./pages/AdminCompanyVerification";
import AllReportsPage from "./pages/AllReportsPage";
import CompanyProfile from "./pages/CompanyProfile";

import {
  jobSeekerRoutes,
  jobSeekerStandaloneRoutes,
  publicJobRoutes,
} from "./routes/jobSeekerRoutes";

// Role-based route protection
const protect = (role, element) => (
  <RequireRole roles={[role]}>{element}</RequireRole>
);

// Public company profile without employer sidebar
function PublicCompanyProfileRoute() {
  const { companyId } = useParams();

  return (
    <div className="mx-auto w-full max-w-7xl px-3 py-4 sm:px-6 sm:py-6 lg:px-8">
      <CompanyProfile companyId={companyId} />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="flex min-h-screen flex-col">
          <Header />

          <main className="flex flex-1 flex-col">
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<SignUp />} />

              {/* Public Job Routes */}
              {publicJobRoutes}

              {/* Admin Routes */}
              <Route
                path="/admin"
                element={protect("admin", <AdminDashboard />)}
              />

              <Route
                path="/admin/manage-accounts"
                element={protect("admin", <ManageAccountsPage />)}
              />

              <Route
                path="/admin/company-verification"
                element={protect("admin", <AdminCompanyVerification />)}
              />

              {/* All Reports & Complaints */}
              <Route
                path="/admin/reports-complaints"
                element={protect("admin", <AllReportsPage />)}
              />

              {/* Employer Routes */}
              <Route
                path="/employerdashboard"
                element={protect("employer", <EmployerDashboard />)}
              />

              <Route
                path="/employer"
                element={protect("employer", <EmployerDashboard />)}
              />

              <Route
                path="/employerdashboard/employer-profile"
                element={protect("employer", <EmployerDashboard />)}
              />

              <Route
                path="/employerdashboard/company-profile"
                element={protect("employer", <EmployerDashboard />)}
              />

              <Route
                path="/employerdashboard/company-public-profile"
                element={protect("employer", <EmployerDashboard />)}
              />

              {/* Employer Company Profile with Sidebar */}
              <Route
                path="/employerdashboard/company/:companyId"
                element={protect("employer", <EmployerDashboard />)}
              />

              <Route
                path="/employerdashboard/verification"
                element={protect("employer", <EmployerDashboard />)}
              />

              <Route
                path="/employerdashboard/post-job"
                element={protect("employer", <EmployerDashboard />)}
              />

              <Route
                path="/employerdashboard/my-posted-jobs"
                element={protect("employer", <EmployerDashboard />)}
              />

              <Route
                path="/employerdashboard/all-applications"
                element={protect("employer", <EmployerDashboard />)}
              />

              <Route
                path="/employerdashboard/search-candidates"
                element={protect("employer", <EmployerDashboard />)}
              />

              <Route
                path="/employerdashboard/jobseeker-profile"
                element={protect("employer", <EmployerDashboard />)}
              />

              <Route
                path="/employerdashboard/reports-complaints"
                element={protect("employer", <EmployerDashboard />)}
              />

              <Route
                path="/post-job"
                element={protect(
                  "employer",
                  <EmployerDashboard initialTab="Post a Job" />
                )}
              />

              <Route
                path="/reports-complaints"
                element={protect(
                  "employer",
                  <EmployerDashboard initialTab="Reports & Complaints" />
                )}
              />

              {/* Public Company Profile without Employer Sidebar */}
              <Route
                path="/company/:companyId"
                element={<PublicCompanyProfileRoute />}
              />

              {/* Job Seeker Routes */}
              {jobSeekerRoutes}
              {jobSeekerStandaloneRoutes}
            </Routes>
          </main>

          <Footer />
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}
