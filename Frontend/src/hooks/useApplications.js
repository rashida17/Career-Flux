import { useCallback, useEffect, useState } from "react";
import { normalizeApplication } from "../utils/applicationUtils";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const getAuthToken = () =>
  localStorage.getItem("careerFluxToken") ||
  sessionStorage.getItem("careerFluxToken") ||
  localStorage.getItem("token") ||
  sessionStorage.getItem("token");

export default function useApplications() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchApplications = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const token = getAuthToken();

      if (!token) {
        throw new Error("Please login again to view your applications.");
      }

      const response = await fetch(
        `${API_BASE_URL}/api/applications/my`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to load applications."
        );
      }

      const applicationList = Array.isArray(data)
        ? data
        : Array.isArray(data.applications)
          ? data.applications
          : [];

      setApplications(applicationList.map(normalizeApplication));
    } catch (fetchError) {
      console.error("My Applications Error:", fetchError);
      setError(fetchError.message);
      setApplications([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(fetchApplications);
  }, [fetchApplications]);

  return {
    applications,
    loading,
    error,
    refetch: fetchApplications,
  };
}
