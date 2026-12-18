import { Link, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function RequireRole({ roles, children }) {
  const location = useLocation();
  const { role, status, refreshSession, dashboardForRole } = useAuth();

  if (status === "checking") {
    return (
      <div
        role="status"
        className="py-16 text-center text-sm font-semibold text-slate-500"
      >
        Checking your session...
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="mx-auto my-12 max-w-lg rounded-2xl border border-stone-200 bg-white p-6 text-center shadow-sm">
        <p className="text-sm font-semibold text-slate-700">
          We could not verify your session. Check your connection and try
          again.
        </p>
        <button
          type="button"
          onClick={refreshSession}
          className="mt-4 rounded-xl bg-brand-500 px-4 py-2 text-sm font-bold text-white transition hover:bg-brand-600"
        >
          Retry
        </button>
        <Link
          to="/login"
          state={{
            from: `${location.pathname}${location.search}${location.hash}`,
            fromState: location.state,
            requiredRole: roles[0],
            accessMessage:
              "We could not verify your session. Sign in again to continue.",
          }}
          className="ml-2 inline-flex rounded-xl border border-stone-200 px-4 py-2 text-sm font-bold text-slate-700 transition hover:bg-stone-50"
        >
          Sign in again
        </Link>
      </div>
    );
  }

  if (status !== "authenticated") {
    const requiredRole = roles[0];
    const type = requiredRole === "employer" ? "employer" : "jobseeker";
    const from = `${location.pathname}${location.search}${location.hash}`;
    const authPath = requiredRole === "admin" ? "/login" : `/signup?type=${type}`;

    return (
      <Navigate
        to={authPath}
        replace
        state={{
          from,
          fromState: location.state,
          requiredRole,
          accessMessage:
            requiredRole === "admin"
              ? "Sign in with an administrator account to continue."
              : undefined,
        }}
      />
    );
  }

  if (!roles.includes(role)) {
    return (
      <div
        role="alert"
        className="mx-auto my-12 max-w-lg rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center"
      >
        <h1 className="text-lg font-extrabold text-slate-900">
          This page is for a different account type.
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          You are signed in as {role}. Continue to your authorized dashboard.
        </p>
        <Link
          to={dashboardForRole(role)}
          className="mt-4 inline-flex rounded-xl bg-brand-500 px-4 py-2 text-sm font-bold text-white transition hover:bg-brand-600"
        >
          Go to your dashboard
        </Link>
      </div>
    );
  }

  return children;
}
