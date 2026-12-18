const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

export const getJobSeekerProfileToken = () =>
  localStorage.getItem("careerFluxToken") ||
  sessionStorage.getItem("careerFluxToken") ||
  localStorage.getItem("token") ||
  sessionStorage.getItem("token");

export async function fetchJobSeekerProfile(token) {
  const response = await fetch(
    `${API_BASE_URL}/api/jobseeker/profile`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );
  const data = await response.json();
  return { response, data };
}

export async function saveJobSeekerProfile(values, token) {
  const response = await fetch(
    `${API_BASE_URL}/api/jobseeker/profile`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(values),
    }
  );
  const data = await response.json();
  return { response, data };
}
