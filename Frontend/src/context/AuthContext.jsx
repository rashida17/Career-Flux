
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import { createPortal } from "react-dom";
import { clearAuthSession } from "../components/Logout";

const AuthContext = createContext(null);
const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

const VALIDATION_PATHS = {
  jobseeker: "/api/applications/my",
  employer: "/api/employer-profile/me",
  admin: "/api/admin/verification-requests/counts",
};

const ROLE_SIGNUP_TYPES = {
  jobseeker: "jobseeker",
  employer: "employer",
  admin: "jobseeker",
};

const getStoredToken = () =>
  localStorage.getItem("careerFluxToken") ||
  sessionStorage.getItem("careerFluxToken") ||
  localStorage.getItem("token") ||
  sessionStorage.getItem("token");

const getStoredUser = () => {
  const raw =
    localStorage.getItem("careerFluxUser") ||
    sessionStorage.getItem("careerFluxUser");

  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw);
    const user = parsed.user || parsed.data?.user || parsed;
    return user && typeof user === "object" ? user : null;
  } catch (error) {
    console.error("Unable to read stored user:", error);
    return null;
  }
};

const normalizeRole = (role) => {
  if (role === "provider") return "employer";
  if (role === "seeker") return "jobseeker";
  return role;
};

const getTokenRole = (token) => {
  try {
    const encodedPayload = token.split(".")[1];
    if (!encodedPayload) return null;

    const rawBase64 = encodedPayload.replace(/-/g, "+").replace(/_/g, "/");
    const base64 =
      rawBase64 + "=".repeat((4 - (rawBase64.length % 4)) % 4);
    const payload = JSON.parse(window.atob(base64));
    return normalizeRole(payload.role);
  } catch {
    return null;
  }
};

const readStoredSession = () => {
  const token = getStoredToken();
  const user = getStoredUser();
  const role = normalizeRole(
    getTokenRole(token) || user?.role || user?.userType || user?.type
  );

  if (!token || !user || !VALIDATION_PATHS[role]) return null;

  return { token, user: { ...user, role }, role };
};

const dashboardForRole = (role) =>
  ({
    jobseeker: "/jobseekerdashboard",
    employer: "/employerdashboard",
    admin: "/admin",
  })[role] || "/";

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const [session, setSession] = useState(() => readStoredSession());
  const [status, setStatus] = useState(() =>
    readStoredSession() ? "checking" : "anonymous"
  );
  const [notice, setNotice] = useState("");
  const noticeTimer = useRef(null);
  const requestId = useRef(0);

  const refreshSession = useCallback(async () => {
    const currentRequest = ++requestId.current;
    const storedSession = readStoredSession();

    setSession(storedSession);

    if (!storedSession) {
      setStatus("anonymous");
      return;
    }

    setStatus("checking");

    try {
      const response = await fetch(
        `${API_BASE_URL}${VALIDATION_PATHS[storedSession.role]}`,
        {
          headers: {
            Authorization: `Bearer ${storedSession.token}`,
          },
        }
      );

      if (currentRequest !== requestId.current) return;

      if (response.status === 401) {
        setSession(null);
        setStatus("anonymous");
        clearAuthSession();
        return;
      }

      if (!response.ok) {
        setStatus("error");
        return;
      }

      setStatus("authenticated");
    } catch (error) {
      if (currentRequest !== requestId.current) return;
      console.error("Unable to validate the current session:", error);
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    const initialRefresh = setTimeout(() => refreshSession(), 0);

    const handleAuthChange = () => refreshSession();

    window.addEventListener("careerFluxAuthChange", handleAuthChange);
    window.addEventListener("storage", handleAuthChange);

    return () => {
      requestId.current += 1;
      clearTimeout(initialRefresh);
      window.removeEventListener("careerFluxAuthChange", handleAuthChange);
      window.removeEventListener("storage", handleAuthChange);
      clearTimeout(noticeTimer.current);
    };
  }, [refreshSession]);

  const showNotice = useCallback((message) => {
    setNotice(message);
    clearTimeout(noticeTimer.current);

    noticeTimer.current = setTimeout(() => {
      setNotice("");
    }, 3000);
  }, []);

  const requestAccess = useCallback(
    (destination, requiredRole, destinationState) => {
      const currentSession = session || readStoredSession();

      const destinationPath =
        typeof destination === "string"
          ? destination
          : `${destination.pathname || "/"}${destination.search || ""}${destination.hash || ""}`;

      if (currentSession && status === "checking") {
        showNotice("Checking your session. Please try again in a moment.");
        return false;
      }

      if (currentSession && status === "error") {
        navigate("/login", {
          state: {
            from: destinationPath,
            fromState: destinationState,
            requiredRole,
            accessMessage:
              "We could not verify your session. Sign in again to continue.",
          },
        });
        return false;
      }

      if (
        currentSession &&
        status === "authenticated" &&
        currentSession.role === requiredRole
      ) {
        navigate(destinationPath, { state: destinationState });
        return true;
      }

      if (currentSession && status === "authenticated") {
        showNotice(
          `This action is available to ${
            requiredRole === "employer" ? "Job Providers" : "Job Seekers"
          } only.`
        );
        return false;
      }

      const signupType = ROLE_SIGNUP_TYPES[requiredRole] || "jobseeker";

      navigate(
        requiredRole === "admin" ? "/login" : `/signup?type=${signupType}`,
        {
          state: {
            from: destinationPath,
            fromState: destinationState,
            requiredRole,
            accessMessage:
              requiredRole === "admin"
                ? "Sign in with an administrator account to continue."
                : undefined,
          },
        }
      );

      return false;
    },
    [navigate, session, showNotice, status]
  );

  const clearNotice = useCallback(() => setNotice(""), []);

  const value = useMemo(
    () => ({
      user: session?.user || null,
      token: session?.token || null,
      role: session?.role || null,
      status,
      isAuthenticated: status === "authenticated",
      isChecking: status === "checking",
      notice,
      clearNotice,
      showNotice,
      refreshSession,
      requestAccess,
      dashboardForRole,
    }),
    [
      clearNotice,
      notice,
      refreshSession,
      requestAccess,
      session,
      showNotice,
      status,
    ]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}

      {notice &&
        createPortal(
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 right-5 z-[999999] flex items-center gap-2 rounded-xl bg-brand-800 px-4 py-3 text-xs text-white shadow-floating"
          >
            <CheckCircle2 size={15} className="text-brand-200" />
            <span>{notice}</span>
          </div>,
          document.body
        )}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const value = useContext(AuthContext);

  if (!value) {
    throw new Error("useAuth must be used within AuthProvider.");
  }

  return value;
}
