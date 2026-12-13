import { useState } from "react";
import { Menu } from "lucide-react";
import JobSeekerSidebar from "./JobSeekerSidebar";
import EmployerSidebar from "./EmployerSidebar";

export default function DashboardLayout({
  navigationItems = [],
  activeTab,
  onNavigate,
  workspaceLabel = "Workspace",
  menuTitle,
  welcomeTitle,
  welcomeSubtitle,
  user,
  role,
  children,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const isJobSeeker = role === "job_seeker" || role === "jobseeker";

  const ActiveSidebar = isJobSeeker ? JobSeekerSidebar : EmployerSidebar;

  return (
    <div className="flex w-full flex-1 flex-col bg-cream font-sans text-slate-900">
      <div className="mx-auto flex w-full max-w-[1600px] gap-6 px-4 py-6 sm:px-6 lg:px-8">
        <ActiveSidebar
          navigationItems={navigationItems}
          activeTab={activeTab}
          onNavigate={onNavigate}
          workspaceLabel={workspaceLabel}
          menuTitle={menuTitle}
          user={user}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />

        {/* Main content */}
        <main className="min-w-0 flex-1 space-y-6">
          {/* Mobile menu button + welcome heading */}
          <div
            className={`flex items-start gap-3 ${
              !(welcomeTitle || welcomeSubtitle) ? "lg:hidden" : ""
            }`}
          >
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
              className="mt-1 rounded-lg border border-stone-200 bg-white p-2 text-slate-600 transition hover:bg-stone-50 lg:hidden"
            >
              <Menu size={20} />
            </button>

            {(welcomeTitle || welcomeSubtitle) && (
              <div>
                {welcomeTitle && (
                  <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
                    {welcomeTitle}
                  </h1>
                )}
                {welcomeSubtitle && (
                  <p className="mt-1 text-sm leading-6 text-slate-500">
                    {welcomeSubtitle}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Page-specific content */}
          {children}
        </main>
      </div>
    </div>
  );
}