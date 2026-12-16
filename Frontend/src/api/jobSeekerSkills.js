const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

const getAuthToken = () =>
  localStorage.getItem("careerFluxToken") ||
  sessionStorage.getItem("careerFluxToken") ||
  localStorage.getItem("token") ||
  sessionStorage.getItem("token");

const authHeaders = (extra = {}) => {
  const token = getAuthToken();
  return { ...extra, ...(token ? { Authorization: `Bearer ${token}` } : {}) };
};

const fileToBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

export async function getSkills() {
  const response = await fetch(`${API_BASE_URL}/api/jobseeker/skills`, {
    headers: authHeaders(),
  });
  const data = await response.json();
  return { ok: response.ok, data };
}

export async function createSkill(values, isAi = false) {
  const response = await fetch(`${API_BASE_URL}/api/jobseeker/skills`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({
      skill_name: values.skill_name.trim(),
      proficiency_level: values.proficiency_level || "Beginner",
      is_ai_suggested: isAi,
    }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Failed to add skill");
  return data;
}

export async function createEvidence(skillId, values) {
  const file = values.mode === "file" ? values.proof_file : null;
  const base64File = file ? await fileToBase64(file) : null;

  const response = await fetch(
    `${API_BASE_URL}/api/jobseeker/skills/${skillId}/evidence`,
    {
      method: "POST",
      headers: authHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({
        evidence_title: values.evidence_title,
        evidence_type: values.evidence_type,
        description: values.description,
        proof_link: base64File || values.proof_link,
        file_name: file ? file.name : null,
      }),
    }
  );
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Failed to add proof");
  return data;
}

export async function deleteSkill(skillId) {
  const response = await fetch(
    `${API_BASE_URL}/api/jobseeker/skills/${skillId}`,
    {
      method: "DELETE",
      headers: authHeaders(),
    }
  );
  if (!response.ok) throw new Error("Failed to delete");
}

export async function deleteEvidence(skillId, evidenceId) {
  const response = await fetch(
    `${API_BASE_URL}/api/jobseeker/skills/${skillId}/evidence/${evidenceId}`,
    {
      method: "DELETE",
      headers: authHeaders(),
    }
  );
  if (!response.ok) throw new Error("Failed to delete");
  return response.json().catch(() => ({}));
}
