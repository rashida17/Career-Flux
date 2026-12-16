const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

export const getAuthToken = () =>
  localStorage.getItem("careerFluxToken") ||
  sessionStorage.getItem("careerFluxToken") ||
  localStorage.getItem("token") ||
  sessionStorage.getItem("token");

export async function fetchJobs(token) {
  const res = await fetch(`${API_BASE_URL}/api/jobs`, {
    headers: token
      ? { Authorization: `Bearer ${token}` }
      : {},
  });
  const data = await res.json();
  return { res, data };
}

export async function fetchMyApplications(token) {
  const res = await fetch(
    `${API_BASE_URL}/api/applications/my`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );
  const data = await res.json();
  return { res, data };
}

export async function submitApplication(jobId, token) {
  const res = await fetch(`${API_BASE_URL}/api/applications`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      jobId,
    }),
  });
  const data = await res.json();
  return { res, data };
}
