// src/components/Logout.jsx
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { LogOut, Loader2 } from "lucide-react";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

const AUTH_STORAGE_KEYS = [
  "careerFluxToken",
  "careerFluxUser",
  "token",
];

export function clearAuthSession() {
  AUTH_STORAGE_KEYS.forEach((key) => {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  });
  window.dispatchEvent(new Event("careerFluxAuthChange"));
}

export async function performLogout(apiBaseUrl = API_BASE_URL) {
  const token =
    localStorage.getItem("careerFluxToken") ||
    sessionStorage.getItem("careerFluxToken") ||
    localStorage.getItem("token") ||
    sessionStorage.getItem("token");

  if (token) {
    try {
      await fetch(`${apiBaseUrl}/api/auth/logout`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      // Ignore network/endpoint errors; always clear local session state
    }
  }

  clearAuthSession();
}

export default function Logout({
  label = "Sign Out",
  redirectTo = "/login",
  className = "",
  icon: Icon = LogOut,
  headless = false,
  onBeforeLogout,
  onAfterLogout,
  children,
}) {
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  const triggerLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      onBeforeLogout?.();
      await performLogout();
      onAfterLogout?.();
      navigate(redirectTo, { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  useEffect(() => {
    if (!headless) return;
    let active = true;
    (async () => {
      onBeforeLogout?.();
      await performLogout();
      if (!active) return;
      onAfterLogout?.();
      navigate(redirectTo, { replace: true });
    })();
    return () => {
      active = false;
    };
  }, [headless, navigate, onAfterLogout, onBeforeLogout, redirectTo]);

  if (headless) return null;

  return (
    <button
      type="button"
      onClick={triggerLogout}
      disabled={loggingOut}
      className={className}
    >
      {children ? (
        children
      ) : (
        <>
          {loggingOut ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            Icon && <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{loggingOut ? "Signing out..." : label}</span>
        </>
      )}
    </button>
  );
}