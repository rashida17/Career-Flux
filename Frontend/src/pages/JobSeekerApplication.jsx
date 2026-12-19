
import { useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Briefcase,
  Building2,
  ChevronRight,
  MapPin,
  Search,
} from "lucide-react";
import ApplicationDetailsModal, {
  ApplicationAvatar,
  ApplicationStatusBadge,
} from "../components/jobseeker/applications/ApplicationDetailsModal";
import SearchBar from "../components/SearchBar";
import SortDropdown from "../components/SortDropdown";
import useApplications from "../hooks/useApplications";
import { formatDate } from "../utils/applicationUtils";

const SORT_OPTIONS = [
  "Newest applied",
  "Oldest applied",
  "Recently updated",
];

function ApplicationRow({ app, onRowClick }) {
  const job = app.job || {};
  const company = app.company || {};

  const wasUpdated =
    app.updated_at && app.updated_at !== app.applied_date;

  const displayStatus =
    app.status === "Accepted" ? "Hired" : app.status;

  return (
    <button
      type="button"
      onClick={() => onRowClick(app)}
      className="group grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-4 rounded-2xl border border-stone-200/80 bg-white px-5 py-4 text-left shadow-2xs transition-all hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md md:grid-cols-[minmax(0,1fr)_160px_200px_32px] md:py-5"
    >
      <div className="col-span-2 flex min-w-0 items-center gap-4 md:col-span-1">
        <ApplicationAvatar
          name={company.company_name}
          image={company.logo}
          size="w-12 h-12 text-base"
        />

        <div className="min-w-0 space-y-1.5">
          <span className="block truncate text-[15px] font-semibold text-stone-900 group-hover:text-brand-600">
            {job.job_title}
          </span>

          <div className="flex min-w-0 items-center gap-1.5 text-xs text-stone-500">
            <Building2 className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{company.company_name}</span>
            <span className="text-stone-300">•</span>
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              {job.location || "Not specified"}
            </span>
          </div>
        </div>
      </div>

      <div className="text-xs">
        <p className="text-sm font-medium text-stone-800">
          <span className="font-normal text-stone-400 md:hidden">
            Applied{" "}
          </span>
          {formatDate(app.applied_date)}
        </p>

        {wasUpdated && (
          <p className="mt-0.5 text-[11px] text-stone-400">
            Updated {formatDate(app.updated_at)}
          </p>
        )}
      </div>

      <div className="flex flex-col items-end gap-1.5 md:items-start">
        <ApplicationStatusBadge status={displayStatus} />
      </div>

      <div className="hidden justify-end md:flex">
        <span className="flex h-8 w-8 items-center justify-center rounded-full text-stone-400 group-hover:bg-brand-50 group-hover:text-brand-600">
          <ChevronRight className="h-4 w-4" />
        </span>
      </div>
    </button>
  );
}

export default function JobSeekerApplication({
  userSkills,
  onNavigate: propOnNavigate,
}) {
  const outlet = useOutletContext() || {};

  const onNavigate =
    propOnNavigate ||
    outlet.onNavigate ||
    ((label, params) => console.log("Navigate:", label, params));

  const resolvedUserSkills =
    Array.isArray(userSkills) ? userSkills : (outlet.user?.skills || []);

  const {
    applications,
    loading: applicationsLoading,
    error: applicationsError,
    refetch: fetchApplications,
  } = useApplications();

  const [selectedStatusTab, setSelectedStatusTab] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState("Newest applied");
  const [selectedAppId, setSelectedAppId] = useState(null);

  const selectedApp = useMemo(
    () =>
      applications.find(
        (application) => application.application_id === selectedAppId
      ) || null,
    [applications, selectedAppId]
  );

  const tabList = useMemo(() => {
    const counts = {
      All: applications.length,

      Applied: applications.filter(
        (application) => application.status === "Applied"
      ).length,

      "Under Review": applications.filter(
        (application) => application.status === "Under Review"
      ).length,

      Shortlisted: applications.filter(
        (application) => application.status === "Shortlisted"
      ).length,

      Hired: applications.filter(
        (application) => application.status === "Accepted"
      ).length,

      Rejected: applications.filter(
        (application) => application.status === "Rejected"
      ).length,

      Withdrawn: applications.filter(
        (application) => application.status === "Withdrawn"
      ).length,
    };

    const baseTabs = [
      "All",
      "Applied",
      "Under Review",
      "Shortlisted",
      "Rejected",
    ];

    if (counts.Hired > 0) {
      baseTabs.splice(4, 0, "Hired");
    }

    if (counts.Withdrawn > 0) {
      baseTabs.push("Withdrawn");
    }

    return baseTabs.map((tab) => ({
      label: tab,
      count: counts[tab] || 0,
    }));
  }, [applications]);

  const filteredApplications = useMemo(() => {
    return applications
      .filter((application) => {
        const matchesTab =
          selectedStatusTab === "All" ||
          (selectedStatusTab === "Hired"
            ? application.status === "Accepted"
            : application.status === selectedStatusTab);

        const query = searchQuery.toLowerCase().trim();

        const matchesSearch =
          !query ||
          application.job?.job_title?.toLowerCase().includes(query) ||
          application.company?.company_name?.toLowerCase().includes(query);

        return matchesTab && matchesSearch;
      })
      .sort((a, b) => {
        if (sortOrder === "Newest applied") {
          return (
            new Date(b.applied_date || 0) -
            new Date(a.applied_date || 0)
          );
        }

        if (sortOrder === "Oldest applied") {
          return (
            new Date(a.applied_date || 0) -
            new Date(b.applied_date || 0)
          );
        }

        if (sortOrder === "Recently updated") {
          return (
            new Date(b.updated_at || 0) -
            new Date(a.updated_at || 0)
          );
        }

        return 0;
      });
  }, [applications, selectedStatusTab, searchQuery, sortOrder]);

  const clearFilters = () => {
    setSelectedStatusTab("All");
    setSearchQuery("");
  };

  return (
    <>
      <div className="space-y-6 max-w-7xl mx-auto pb-12 font-sans">
        <section className="mb-2 pt-4 pb-6">
          <div className="w-full max-w-5xl space-y-6">
            <div>
              <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
                Applications
              </h1>

              <p className="mt-1 text-sm text-stone-500">
                Manage your active job submissions and track interview invitations.
              </p>
            </div>

            <SearchBar
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Search job title or company..."
              onSubmit={(event) => event.preventDefault()}
            />

            <div className="flex flex-wrap items-center gap-2 pt-2">
              {tabList.map((tab) => {
                const isActive = selectedStatusTab === tab.label;

                return (
                  <button
                    key={tab.label}
                    type="button"
                    onClick={() => setSelectedStatusTab(tab.label)}
                    className={`inline-flex items-center gap-1.5 rounded-2xl border px-3.5 py-2 text-xs font-semibold transition-all ${
                      isActive
                        ? "border-brand-500 bg-brand-50 text-brand-700 shadow-xs"
                        : "border-stone-200 bg-stone-50/50 text-slate-700 hover:bg-white"
                    }`}
                  >
                    <span>{tab.label}</span>

                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                        isActive
                          ? "bg-brand-500 text-white"
                          : "bg-stone-200/70 text-stone-600"
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}

              <SortDropdown
                options={SORT_OPTIONS}
                value={sortOrder}
                onChange={setSortOrder}
              />
            </div>
          </div>
        </section>

        {applicationsLoading ? (
          <div className="rounded-2xl border border-stone-200 bg-white px-6 py-16 text-center">
            <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-4 border-stone-200 border-t-brand-500" />
            <p className="text-sm font-semibold text-stone-600">
              Loading your applications...
            </p>
          </div>
        ) : applicationsError ? (
          <div className="rounded-2xl border border-red-200 bg-white px-6 py-12 text-center">
            <AlertTriangle className="mx-auto mb-3 h-8 w-8 text-red-500" />

            <h3 className="text-sm font-bold text-red-600">
              Unable to load applications
            </h3>

            <p className="mt-2 text-xs text-stone-500">
              {applicationsError}
            </p>

            <button
              onClick={fetchApplications}
              className="mt-4 rounded-xl bg-brand-500 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-600"
            >
              Try again
            </button>
          </div>
        ) : filteredApplications.length === 0 ? (
          <div className="space-y-4 rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-16 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 ring-1 ring-brand-200">
              {applications.length === 0 ? (
                <Briefcase className="h-6 w-6" />
              ) : (
                <Search className="h-6 w-6" />
              )}
            </div>

            <div className="mx-auto max-w-sm space-y-1">
              <h3 className="text-sm font-bold text-slate-900">
                {applications.length === 0
                  ? "You haven't applied to any job yet"
                  : "No matching applications found"}
              </h3>

              <p className="text-xs text-stone-500">
                {applications.length === 0
                  ? "Explore available positions and submit your application."
                  : "Try adjusting your search query or selecting a different status filter tab."}
              </p>
            </div>

            <div className="pt-2">
              {applications.length === 0 ? (
                <button
                  onClick={() => onNavigate("Find Jobs")}
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-600"
                >
                  Browse Jobs
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  onClick={clearFilters}
                  className="rounded-xl bg-stone-100 px-4 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-200"
                >
                  Clear filters
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-stone-200 bg-stone-50/50 p-4 shadow-soft">
            <div
              aria-hidden="true"
              className="hidden grid-cols-[minmax(0,1fr)_160px_200px_32px] gap-4 px-[21px] pb-3 pt-1 text-[11px] font-semibold uppercase tracking-wider text-stone-500 md:grid"
            >
              <div>Job &amp; Company</div>
              <div>Applied</div>
              <div>Status</div>
              <div />
            </div>

            <ul role="list" className="space-y-3">
              {filteredApplications.map((application) => (
                <li key={application.application_id}>
                  <ApplicationRow
                    app={application}
                    onRowClick={(selectedApplication) =>
                      setSelectedAppId(selectedApplication.application_id)
                    }
                  />
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <ApplicationDetailsModal
        app={selectedApp}
        isOpen={Boolean(selectedApp)}
        onClose={() => setSelectedAppId(null)}
        userSkills={resolvedUserSkills}
        onNavigate={onNavigate}
      />
    </>
  );
}
