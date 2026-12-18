
import { useState } from "react";
import AuthLayout, {
  GoogleButton,
  Divider,
  Field,
  FormError,
  SubmitButton,
  MailIcon,
  LockIcon,
} from "../components/AuthLayout";

import RoleSelectModal from "../components/RoleSelectModal";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

const LOGIN = {
  badge: "Welcome to CareerFlux",
  cta: "Sign In",
  slides: [
    {
      title: "Your Career, Your Future",
      text: "Explore opportunities and take the next step toward your goals.",
      icon: "globe",
    },
    {
      title: "Smart Matches, Better Opportunities",
      text: "Connect with the right opportunities and talent through CareerFlux.",
      icon: "bulb",
    },
    {
      title: "Make Your Next Move",
      text: "Discover possibilities, build connections, and move forward with confidence.",
      icon: "rocket",
    },
  ],
};

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { dashboardForRole } = useAuth();
  const returnTo = location.state?.from;
  const returnState = location.state?.fromState;

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);

  // Google new-user role selection
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [pendingGoogleCredential, setPendingGoogleCredential] = useState("");

  // Navbar Register button handler
  const handleAuth = (action) => {
    if (action === "Register") {
      navigate("/signup", { state: location.state });
    }
  };

  const update = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });

    setError("");
    setSuccess("");
  };

  // Save authentication data and redirect according to database role
  const finishLogin = (data) => {
    if (!data.user || !data.token) {
      setError("Invalid server response. Please try again.");
      return;
    }

    const loggedInUser = JSON.stringify({
      email: data.user.email,
      role: data.user.role,
    });

    const tokenStorage = remember ? localStorage : sessionStorage;

    tokenStorage.setItem("careerFluxToken", data.token);

    if (remember) {
      sessionStorage.removeItem("careerFluxToken");
      localStorage.setItem("careerFluxUser", loggedInUser);
      sessionStorage.removeItem("careerFluxUser");
    } else {
      localStorage.removeItem("careerFluxToken");
      sessionStorage.setItem("careerFluxUser", loggedInUser);
      localStorage.removeItem("careerFluxUser");
    }

    window.dispatchEvent(new Event("careerFluxAuthChange"));

    setSuccess(data.message || "Login successful!");

    setTimeout(() => {
      if (!["employer", "admin", "jobseeker"].includes(data.user.role)) {
        setError("Invalid user role.");
        return;
      }
      navigate(returnTo || dashboardForRole(data.user.role), {
        replace: true,
        state: returnTo ? returnState : undefined,
      });
    }, 1000);
  };

  // Normal email/password login
  const submit = async (e) => {
    e.preventDefault();

    if (loading) return;

    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const response = await fetch(`${API}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: form.email.trim(),
          password: form.password,
          remember,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Invalid email or password.");
        return;
      }

      finishLogin(data);
    } catch (err) {
      console.error("Login error:", err);

      setError(
        err.message === "Failed to fetch"
          ? "Cannot reach the server. Is the backend running?"
          : err.message || "Server is not working."
      );
    } finally {
      setLoading(false);
    }
  };

  // Google Sign-In
  const handleGoogle = async (credential) => {
    if (loading) return;

    setError("");
    setSuccess("");
    setLoading(true);

    try {
      // First verify Google account without assigning a role
      const response = await fetch(`${API}/api/auth/google`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          credential,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Google login failed.");
        return;
      }

      // New Google user: open the existing RoleSelectModal
      if (data.requiresRoleSelection || data.code === "ROLE_REQUIRED") {
        setPendingGoogleCredential(credential);
        setShowRoleModal(true);
        return;
      }

      // Existing Google user: login directly
      finishLogin(data);
    } catch (err) {
      console.error("Google login error:", err);

      setError(
        err.message === "Failed to fetch"
          ? "Cannot reach the server. Is the backend running?"
          : err.message || "Google login failed."
      );
    } finally {
      setLoading(false);
    }
  };

  // Create a new Google account after role selection
  const handleRoleSelect = async (selectedRole) => {
    if (loading || !pendingGoogleCredential) return;

    setError("");
    setSuccess("");
    setLoading(true);

    // Map modal roles to backend roles
    const roleValue =
      selectedRole === "provider" ? "employer" : "jobseeker";

    try {
      const response = await fetch(`${API}/api/auth/google`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          credential: pendingGoogleCredential,
          role: roleValue,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setShowRoleModal(false);
        setError(data.message || "Could not create your account.");
        return;
      }

      setShowRoleModal(false);
      setPendingGoogleCredential("");

      // Save account and redirect to selected role's dashboard
      finishLogin(data);
    } catch (err) {
      console.error("Google account creation error:", err);

      setShowRoleModal(false);

      setError(
        err.message === "Failed to fetch"
          ? "Cannot reach the server. Is the backend running?"
          : err.message || "Could not create your account."
      );
    } finally {
      setLoading(false);
    }
  };

  // Close role selection modal
  const closeRoleModal = () => {
    setShowRoleModal(false);
    setPendingGoogleCredential("");
  };

  return (
    <>
      <AuthLayout
        title="Welcome back"
        onAuth={handleAuth}
        showcase={LOGIN}
        footer={
          <>
            Don't have an account?{" "}
            <Link
              to="/signup"
              state={location.state}
              className="font-bold text-[#C84B31]"
            >
              Create account
            </Link>
          </>
        }
      >
        {location.state?.accessMessage && (
          <p
            role="status"
            className="mb-4 rounded-xl border border-brand-200 bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-700"
          >
            {location.state.accessMessage}
          </p>
        )}
        <GoogleButton
          text="signin_with"
          onCredential={handleGoogle}
        />

        <Divider>or continue with email</Divider>

        <form onSubmit={submit}>
          <Field
            icon={<MailIcon />}
            type="email"
            name="email"
            placeholder="Email address"
            value={form.email}
            onChange={update}
            autoComplete="email"
          />

          <Field
            icon={<LockIcon />}
            password
            type="password"
            name="password"
            placeholder="Password"
            value={form.password}
            onChange={update}
            autoComplete="current-password"
          />

          <label className="my-3 flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
            />
            Keep me signed in
          </label>

          <SubmitButton>
            {loading ? "Signing in..." : LOGIN.cta}
          </SubmitButton>

          <FormError message={error} />

          {success && (
            <p className="mb-2 text-[13px] font-semibold text-brand-700">
              {success}
            </p>
          )}
        </form>
      </AuthLayout>

      {/* Reuse existing RoleSelectModal for new Google users */}
      {showRoleModal && (
        <RoleSelectModal
          onSelect={handleRoleSelect}
          onClose={closeRoleModal}
          onSignIn={closeRoleModal}
        />
      )}
    </>
  );
}
