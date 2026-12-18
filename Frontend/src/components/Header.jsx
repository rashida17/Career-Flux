import { useCallback, useEffect, useRef, useState } from "react";
import {
  Menu,
  X,
  Search,
  Bell,
  ChevronDown,
  LayoutDashboard,
  Settings,
  User,
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Logout from "./Logout";
import RoleSelectModal from "./RoleSelectModal";
import { useAuth } from "../context/AuthContext";
import { getBrowseJobsPath } from "../utils/jobSeekerNavigation";

// ==========================================
// CONSTANTS & HELPERS
// ==========================================

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

const DEFAULT_NAV_LINKS = [
  { href: "/#home", id: "home", label: "Home" },
  { href: "/jobs", id: "jobs", label: "Jobs" },
  { href: "/#about", id: "about", label: "About Us" },
];

const PROFILE_LINKS = [
  { label: "Dashboard", id: "dashboard", icon: LayoutDashboard },
  { label: "My Profile", id: "profile", icon: User },
  { label: "Account Settings", id: "settings", icon: Settings },
];

const focusRingClass =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2";

// Fallback readers (from File 1). AuthContext is the primary source;
// these are used only when the context has no token / user yet.
const getAuthToken = () =>
  localStorage.getItem("careerFluxToken") ||
  sessionStorage.getItem("careerFluxToken") ||
  localStorage.getItem("token") ||
  sessionStorage.getItem("token");

const getStoredUser = () => {
  try {
    const storedUser =
      localStorage.getItem("careerFluxUser") ||
      sessionStorage.getItem("careerFluxUser");

    if (!storedUser) return null;

    const parsed = JSON.parse(storedUser);
    return parsed.user || parsed.data?.user || parsed;
  } catch (error) {
    console.error("Unable to read authenticated user:", error);
    return null;
  }
};

// Storage keys that matter for the auth fallback (used to filter the
// cross-tab `storage` event so unrelated keys don't trigger re-syncs).
const AUTH_STORAGE_KEYS = ["careerFluxToken", "careerFluxUser", "token"];

// Role-specific fallback dashboards. Used only when AuthContext's
// dashboardForRole() does not return a valid route.
const FALLBACK_DASHBOARD_PATHS = {
  admin: "/admin",
  employer: "/employerdashboard",
  jobseeker: "/jobseekerdashboard",
};

const isValidRoute = (path) =>
  typeof path === "string" && path.startsWith("/") && path.length > 1;

const resolveDashboardPath = (role, dashboardForRole) => {
  let path = null;
  try {
    path = dashboardForRole?.(role);
  } catch (error) {
    console.error("dashboardForRole failed:", error);
  }

  if (isValidRoute(path)) return path;

  return (
    FALLBACK_DASHBOARD_PATHS[role] || FALLBACK_DASHBOARD_PATHS.jobseeker
  );
};

// Used to avoid replacing state with an identical value (prevents
// needless re-renders and profile re-fetches on repeated sync events).
const isSameValue = (a, b) => {
  if (a === b) return true;
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
};

// ==========================================
// LOGO (standalone component, from File 2)
// ==========================================

function HeaderLogo({ isAuthenticated, onDashboard, navigate }) {
  return (
    <button
      type="button"
      onClick={() => (isAuthenticated ? onDashboard() : navigate("/"))}
      className={`group flex shrink-0 items-center rounded-xl text-left ${focusRingClass}`}
      aria-label="CareerFlux home"
    >
      <img
        src="/CareerFlux-logo-transparent.png"
        alt="CareerFlux"
        className="h-9 w-auto max-w-[155px] object-contain transition-transform duration-200 group-hover:scale-[1.03] sm:h-10 sm:max-w-[175px]"
      />
    </button>
  );
}

// ==========================================
// MAIN HEADER COMPONENT
// ==========================================

export default function Header({
  onAuth,
  onSearch,
  onNavigate,
  onLogout,
  navItems = DEFAULT_NAV_LINKS,
  user: userProp,
  role: roleProp,
  unreadNotifications = 0,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    user: authUser,
    token: authToken,
    role: authRole,
    status,
    showNotice,
    dashboardForRole,
  } = useAuth();

  // State
  const [storedUser, setStoredUser] = useState(() => getStoredUser());
  const [storedToken, setStoredToken] = useState(() => getAuthToken());
  const [failedAvatarUrl, setFailedAvatarUrl] = useState(null);
  const [profileData, setProfileData] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [roleOpen, setRoleOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const dropdownRef = useRef(null);

  // An explicit "unauthenticated" state from AuthContext always wins:
  // stored data is never used as a fallback in that case.
  const authBlocked = status === "unauthenticated";

  // Token: AuthContext first, then stored token (fallback only)
  const token = authToken || (authBlocked ? null : storedToken);

  // User: prop > AuthContext > stored user (fallback only)
  const user =
    userProp !== undefined
      ? userProp
      : authUser || (authBlocked ? null : storedUser);

  // Primitive flag so profile fetching doesn't re-run when only the
  // identity of the user object changes.
  const hasUser = Boolean(user);

  // Authenticated check
  // - prop wins if provided
  // - AuthContext status is the main signal
  // - stored-user fallback applies only when the context has not
  //   explicitly said "unauthenticated"
  const isAuthenticated =
    userProp !== undefined
      ? Boolean(userProp)
      : status === "authenticated" ||
        (status === "checking" && Boolean(user && token)) ||
        (!authBlocked && !authUser && Boolean(storedUser && token));

  const rawRole =
    roleProp ||
    user?.role ||
    user?.userType ||
    user?.type ||
    authRole ||
    "jobseeker";
  const roleKey = String(rawRole).toLowerCase();
  const normalizedRole = roleKey === "provider" ? "employer" : roleKey;
  const isEmployer = normalizedRole === "employer";

  // Dashboard path: AuthContext helper first (if it returns a valid route),
  // otherwise a role-specific fallback. Admins never fall back to the
  // job seeker dashboard.
  const dashboardPath = resolveDashboardPath(
    normalizedRole,
    dashboardForRole
  );

  const displayName =
    profileData?.full_name ||
    profileData?.fullName ||
    profileData?.companyName ||
    profileData?.company_name ||
    user?.name ||
    user?.firstName ||
    (isEmployer
      ? "Employer"
      : normalizedRole === "admin"
      ? "Admin"
      : "Job Seeker");

  const avatarUrl =
    profileData?.photo ||
    profileData?.logo ||
    profileData?.companyLogo ||
    profileData?.company_logo ||
    user?.avatar ||
    user?.profilePicture ||
    user?.photo ||
    user?.logo ||
    user?.companyLogo ||
    user?.company_logo;

  // Active nav check based on current route/hash
  const isNavLinkActive = (href, index) => {
    const currentFull = `${location.pathname}${location.hash}`;
    if (currentFull === href) return true;
    if (
      location.pathname === "/" &&
      !location.hash &&
      index === 0
    ) {
      return true;
    }
    return false;
  };

  // ==========================================
  // FETCH PROFILE DATA (JOB SEEKER & EMPLOYER)
  // ==========================================

  const fetchProfile = useCallback(
    async (signal) => {
      if (!hasUser) {
        setProfileData(null);
        return;
      }

      if (!token) {
        setProfileData(null);
        return;
      }

      const endpoint =
        normalizedRole === "employer"
          ? `${API_BASE_URL}/api/employer-profile/me`
          : normalizedRole === "jobseeker"
          ? `${API_BASE_URL}/api/jobseeker/profile`
          : null;

      if (!endpoint) {
        setProfileData(null);
        return;
      }

      try {
        const res = await fetch(endpoint, {
          headers: { Authorization: `Bearer ${token}` },
          signal,
        });

        if (signal?.aborted) return;

        if (res.ok) {
          const data = await res.json();
          if (signal?.aborted) return;
          setProfileData(
            data.profile || data.employer || data.data || data || null
          );
        } else {
          setProfileData(null);
        }
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error("Failed to fetch header profile details:", err);
        }
      }
    },
    [hasUser, normalizedRole, token]
  );

  // Profile fetch + profile-update listener
  useEffect(() => {
    let controller = new AbortController();

    // Each load cancels the previous in-flight request so an older
    // response can never overwrite a newer one.
    const loadProfile = () => {
      controller.abort();
      controller = new AbortController();
      fetchProfile(controller.signal);
    };

    const profileRequest = setTimeout(loadProfile, 0);

    const handleProfileUpdate = () => loadProfile();
    window.addEventListener("careerFluxProfileUpdate", handleProfileUpdate);

    return () => {
      clearTimeout(profileRequest);
      controller.abort();
      window.removeEventListener(
        "careerFluxProfileUpdate",
        handleProfileUpdate
      );
    };
  }, [fetchProfile]);

  // Auth-change listeners keep the stored-user/token fallback in sync
  // after login/logout events (same tab) and across tabs. State is only
  // replaced when the stored value actually changed.
  useEffect(() => {
    const syncStoredAuth = () => {
      const nextUser = getStoredUser();
      const nextToken = getAuthToken();
      setStoredUser((prev) => (isSameValue(prev, nextUser) ? prev : nextUser));
      setStoredToken((prev) => (prev === nextToken ? prev : nextToken));
    };

    const handleAuthChange = () => syncStoredAuth();

    const handleStorage = (event) => {
      // event.key is null when storage is cleared entirely
      if (event.key === null || AUTH_STORAGE_KEYS.includes(event.key)) {
        syncStoredAuth();
      }
    };

    window.addEventListener("careerFluxAuthChange", handleAuthChange);
    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener("careerFluxAuthChange", handleAuthChange);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  // When AuthContext explicitly reports "unauthenticated", drop the stored
  // fallback so stale data can't resurface later.
  useEffect(() => {
    if (status === "unauthenticated") {
      setStoredUser(null);
      setStoredToken(null);
    }
  }, [status]);

  // ==========================================
  // CLOSE MENUS ON OUTSIDE CLICK OR ESCAPE
  // ==========================================

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        setProfileOpen(false);
        setNotificationsOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setProfileOpen(false);
        setNotificationsOpen(false);
        setMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // ==========================================
  // HANDLERS
  // ==========================================

  const openAuth = (mode) => {
    setMenuOpen(false);

    if (onAuth) {
      onAuth(mode);
      return;
    }

    if (mode === "Login") {
      setRoleOpen(false);
      navigate("/login");
    } else if (mode === "Register") {
      setRoleOpen(true);
    }
  };

  const handleRoleSelect = (selectedRole) => {
    setRoleOpen(false);
    const type = selectedRole === "provider" ? "employer" : "jobseeker";
    navigate(`/signup?type=${type}`);
  };

  const handleNavigate = (id) => {
    setProfileOpen(false);
    setNotificationsOpen(false);
    setMenuOpen(false);

    if (onNavigate) {
      onNavigate(id);
      return;
    }

    if (id === "dashboard") {
      navigate(dashboardPath);
    } else if (id === "profile") {
      if (normalizedRole === "jobseeker") {
        navigate("/jobseekerdashboard/profile");
      } else if (normalizedRole === "employer") {
        navigate("/employerdashboard/employer-profile");
      } else {
        showNotice?.("There is no separate profile page for this account.");
      }
    } else if (id === "home") {
      navigate("/#home");
    } else if (id === "jobs") {
      navigate(getBrowseJobsPath(normalizedRole, isAuthenticated, status));
    } else if (id === "about") {
      navigate("/#about");
    } else if (id === "settings") {
      showNotice?.("Account Settings is not available yet.");
    }
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    const query = searchQuery.trim();
    if (!query) return;

    setMenuOpen(false);

    if (onSearch) {
      onSearch(query);
    } else if (isEmployer) {
      navigate(
        `/employerdashboard/search-candidates?search=${encodeURIComponent(query)}`
      );
    } else {
      navigate(`/jobs?search=${encodeURIComponent(query)}`);
    }
  };

  // ==========================================
  // GUEST HEADER
  // ==========================================

  if (!isAuthenticated) {
    return (
      <>
        <header className="sticky top-0 z-50 border-b border-stone-200/70 bg-white/95 backdrop-blur-md">
          <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
            <HeaderLogo
              isAuthenticated={isAuthenticated}
              onDashboard={() => handleNavigate("dashboard")}
              navigate={navigate}
            />

            {/* Desktop Navigation */}
            <nav
              aria-label="Main navigation"
              className="hidden items-center gap-8 md:flex"
            >
              {navItems.map((link, index) => {
                const active = isNavLinkActive(link.href, index);
                return (
                  <Link
                    key={link.href}
                    to={link.href}
                    aria-current={active ? "page" : undefined}
                    className={`rounded-lg px-1 py-1 text-sm transition ${focusRingClass} ${
                      active
                        ? "font-bold text-brand-500"
                        : "font-semibold text-stone-600 hover:text-brand-500"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            {/* Guest Actions */}
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => openAuth("Login")}
                className={`h-10 rounded-xl px-3 text-sm font-bold text-slate-700 transition hover:bg-stone-50 hover:text-brand-500 sm:px-4 ${focusRingClass}`}
              >
                Sign In
              </button>

              <button
                type="button"
                onClick={() => openAuth("Register")}
                className={`h-10 rounded-xl bg-brand-500 px-4 text-sm font-bold text-white shadow-sm shadow-brand-500/20 transition hover:-translate-y-0.5 hover:bg-brand-600 sm:px-5 ${focusRingClass}`}
              >
                Register
              </button>

              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                aria-expanded={menuOpen}
                aria-label="Toggle navigation menu"
                className={`ml-0.5 flex h-10 w-10 items-center justify-center rounded-xl border border-stone-200 text-slate-700 transition hover:bg-stone-50 md:hidden ${focusRingClass}`}
              >
                {menuOpen ? (
                  <X className="h-5 w-5" />
                ) : (
                  <Menu className="h-5 w-5" />
                )}
              </button>
            </div>
          </div>

          {/* Guest Mobile Drawer */}
          {menuOpen && (
            <nav
              aria-label="Mobile navigation"
              className="border-t border-stone-100 bg-white px-4 py-3 md:hidden"
            >
              <div className="flex flex-col gap-1">
                {navItems.map((link, index) => {
                  const active = isNavLinkActive(link.href, index);
                  return (
                    <Link
                      key={link.href}
                      to={link.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setMenuOpen(false)}
                      className={`rounded-xl px-3 py-2.5 text-sm transition ${focusRingClass} ${
                        active
                          ? "bg-brand-50 font-bold text-brand-600"
                          : "font-semibold text-stone-600 hover:bg-stone-50 hover:text-brand-600"
                      }`}
                    >
                      {link.label}
                    </Link>
                  );
                })}
              </div>
            </nav>
          )}
        </header>

        {roleOpen && (
          <RoleSelectModal
            onSelect={handleRoleSelect}
            onClose={() => setRoleOpen(false)}
            onSignIn={() => {
              setRoleOpen(false);
              navigate("/login");
            }}
          />
        )}
      </>
    );
  }

  // ==========================================
  // AUTHENTICATED HEADER
  // ==========================================

  return (
    <header className="sticky top-0 z-50 border-b border-stone-200/70 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <HeaderLogo
          isAuthenticated={isAuthenticated}
          onDashboard={() => handleNavigate("dashboard")}
          navigate={navigate}
        />

        {/* Authenticated Desktop Navigation */}
        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-7 lg:flex"
        >
          {navItems.map((link, index) => {
            const navId =
              link.id || link.label.toLowerCase().replace(" us", "");
            const active = isNavLinkActive(link.href, index);
            return (
              <button
                key={link.href}
                type="button"
                onClick={() => handleNavigate(navId)}
                aria-current={active ? "page" : undefined}
                className={`rounded-lg px-1 py-1 text-sm transition ${focusRingClass} ${
                  active
                    ? "font-bold text-brand-500"
                    : "font-semibold text-stone-600 hover:text-brand-500"
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </nav>

        {/* Right Controls (Unified 40px Height) */}
        <div
          ref={dropdownRef}
          className="flex items-center gap-2 sm:gap-2.5"
        >
          {/* Desktop Search */}
          <form
            onSubmit={handleSearchSubmit}
            className="hidden h-10 w-52 items-center gap-2 rounded-full border border-stone-200/90 bg-stone-50/90 px-3.5 transition-all duration-150 focus-within:border-brand-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-brand-500/10 md:flex lg:w-64"
          >
            <Search className="h-4 w-4 shrink-0 text-brand-500" />

            <input
              type="text"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={
                isEmployer
                  ? "Search candidates..."
                  : "Search jobs, companies..."
              }
              className="min-w-0 flex-1 bg-transparent text-sm font-medium text-slate-800 outline-none placeholder:text-stone-400"
              aria-label="Search"
            />

            {searchQuery.trim().length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  onSearch?.("");
                }}
                aria-label="Clear search"
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-stone-400 transition hover:bg-stone-200/70 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </form>

          {/* Notifications */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotificationsOpen((open) => !open);
                setProfileOpen(false);
              }}
              aria-expanded={notificationsOpen}
              aria-label={
                unreadNotifications > 0
                  ? `Notifications (${unreadNotifications} unread)`
                  : "Notifications"
              }
              className={`relative flex h-10 w-10 items-center justify-center rounded-full border border-stone-200/90 text-slate-700 transition hover:border-brand-500/40 hover:bg-brand-50 hover:text-brand-500 ${focusRingClass}`}
            >
              <Bell className="h-[18px] w-[18px]" />
              {unreadNotifications > 0 && (
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-brand-500 ring-2 ring-white" />
              )}
            </button>

            {notificationsOpen && (
              <div className="absolute right-0 z-50 mt-2.5 w-72 rounded-2xl border border-stone-200 bg-white p-3.5 shadow-xl shadow-stone-900/10">
                <h3 className="border-b border-stone-100 pb-2.5 text-xs font-bold text-slate-900">
                  Notifications
                </h3>
                <p className="mt-3 rounded-xl bg-stone-50 p-3 text-xs text-stone-500">
                  You are all caught up. New notifications will appear here.
                </p>
              </div>
            )}
          </div>

          {/* Profile Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setProfileOpen((open) => !open);
                setNotificationsOpen(false);
              }}
              className={`flex h-10 items-center gap-2 rounded-full border py-1 pl-1 pr-2.5 transition sm:pr-3 ${focusRingClass} ${
                profileOpen
                  ? "border-brand-500 bg-brand-50 ring-2 ring-brand-500/15"
                  : "border-stone-200/90 hover:border-stone-300 hover:bg-stone-50"
              }`}
              aria-expanded={profileOpen}
              aria-label="Open user profile menu"
            >
              {avatarUrl && failedAvatarUrl !== avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={`${displayName}'s profile`}
                  className="h-8 w-8 rounded-full object-cover"
                  onError={() => setFailedAvatarUrl(avatarUrl)}
                />
              ) : (
                <span className="flex h-8 w-8 items-center justify-center rounded-full border border-brand-500/20 bg-brand-50 text-brand-500">
                  <User className="h-4 w-4" />
                </span>
              )}

              <span className="hidden max-w-[120px] truncate text-xs font-bold text-slate-800 sm:inline">
                {displayName}
              </span>

              <ChevronDown
                className={`h-3.5 w-3.5 text-stone-400 transition-transform ${
                  profileOpen ? "rotate-180 text-brand-500" : ""
                }`}
              />
            </button>

            {profileOpen && (
              <div className="absolute right-0 z-50 mt-2.5 w-56 rounded-2xl border border-stone-200 bg-white p-1.5 shadow-xl shadow-stone-900/10">
                <div className="border-b border-stone-100 px-3 py-2">
                  <p className="truncate text-xs font-bold text-slate-900">
                    {displayName}
                  </p>
                  <p className="mt-0.5 text-[11px] capitalize text-stone-500">
                    {normalizedRole === "employer"
                      ? "Employer"
                      : normalizedRole === "admin"
                      ? "Admin"
                      : "Job Seeker"}
                  </p>
                </div>

                <div className="space-y-0.5 py-1">
                  {PROFILE_LINKS.map((link) => {
                    const Icon = link.icon || User;
                    return (
                      <button
                        key={link.id}
                        type="button"
                        onClick={() => handleNavigate(link.id)}
                        className={`group flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-slate-700 transition hover:bg-brand-50 hover:text-brand-500 ${focusRingClass}`}
                      >
                        <Icon className="h-4 w-4 shrink-0 text-stone-400 group-hover:text-brand-500" />
                        {link.label}
                      </button>
                    );
                  })}
                </div>

                <div className="my-1 border-t border-stone-100" />

                <Logout
                  label="Logout"
                  redirectTo="/login"
                  onBeforeLogout={() => {
                    setProfileOpen(false);
                    setNotificationsOpen(false);
                    setMenuOpen(false);
                  }}
                  onAfterLogout={() => {
                    setStoredUser(null);
                    setStoredToken(null);
                    setProfileData(null);
                    onLogout?.();
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-brand-500 transition hover:bg-brand-50 ${focusRingClass}`}
                />
              </div>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            className={`flex h-10 w-10 items-center justify-center rounded-full border border-stone-200 text-slate-700 transition hover:bg-stone-50 lg:hidden ${focusRingClass}`}
            aria-label="Toggle navigation menu"
          >
            {menuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* Authenticated Mobile Navigation & Search */}
      {menuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-stone-100 bg-white px-4 py-3 lg:hidden"
        >
          <div className="mx-auto flex max-w-7xl flex-col gap-2">
            {/* Mobile Search */}
            <form
              onSubmit={handleSearchSubmit}
              className="flex h-10 items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3 focus-within:border-brand-500 focus-within:bg-white md:hidden"
            >
              <Search className="h-4 w-4 shrink-0 text-brand-500" />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder={
                  isEmployer
                    ? "Search candidates..."
                    : "Search jobs, companies..."
                }
                className="w-full min-w-0 bg-transparent text-sm font-medium text-slate-800 outline-none placeholder:text-stone-400"
                aria-label="Search"
              />
            </form>

            {navItems.map((link, index) => {
              const navId =
                link.id || link.label.toLowerCase().replace(" us", "");
              const active = isNavLinkActive(link.href, index);
              return (
                <button
                  key={link.href}
                  type="button"
                  onClick={() => handleNavigate(navId)}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-xl px-3 py-2.5 text-left text-sm transition ${focusRingClass} ${
                    active
                      ? "bg-brand-50 font-bold text-brand-600"
                      : "font-semibold text-stone-600 hover:bg-stone-50 hover:text-brand-500"
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
