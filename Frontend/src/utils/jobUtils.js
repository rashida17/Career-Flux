export const NOT_SPECIFIED_LABEL = "Not specified";

function parseExperienceMin(experience = "") {
  if (/fresh|0-1|entry/i.test(experience)) return 0;
  if (/1-2|2-4/i.test(experience)) return 2;
  if (/4-6|6\+/i.test(experience)) return 4;
  return 0;
}

export function normalizeJob(job) {
  const employer =
    job.employer && typeof job.employer === "object"
      ? job.employer
      : null;
  const createdTime = job.createdAt
    ? new Date(job.createdAt).getTime()
    : Date.now();
  const skills = Array.isArray(job.skills) ? job.skills : [];
  const requiredSkills = Array.isArray(job.skills)
    ? job.skills
    : Array.isArray(job.requiredSkills)
      ? job.requiredSkills
      : [];
  const experience = job.experience || "Entry Level (0-1 years)";
  const workMode = job.workMode || job.mode || "On-site";
  const jobType = job.jobType || job.type || "";

  return {
    ...job,
    id: job._id || job.id,
    employer_id: employer?._id || job.employer || job.employer_id,
    companyId:
      job.companyId ||
      job.companyProfileId ||
      job.company_profile_id ||
      job.company?._id ||
      job.company?.id ||
      "",
    company:
      job.companyName ||
      (typeof job.company === "string" ? job.company : job.company?.name) ||
      employer?.companyName ||
      employer?.name ||
      "Company",
    logoUrl:
      job.companyLogo ||
      job.logoUrl ||
      job.company?.logo ||
      employer?.logo ||
      "",
    verified: job.verified || false,
    type:
      typeof jobType === "string"
        ? jobType.toLowerCase().replace(/\s+/g, "-")
        : "",
    workMode,
    mode: workMode,
    experience,
    experienceMin:
      typeof job.experienceMin === "number"
        ? job.experienceMin
        : parseExperienceMin(experience),
    industry: job.industry || job.qualification || "General",
    level: job.experience || NOT_SPECIFIED_LABEL,
    skills,
    requiredSkills,
    salary: job.salary || NOT_SPECIFIED_LABEL,
    postedDaysAgo:
      typeof job.postedDaysAgo === "number"
        ? job.postedDaysAgo
        : Number.isFinite(createdTime)
          ? Math.max(0, Math.floor((Date.now() - createdTime) / 86400000))
          : 0,
    is_active: job.status ? job.status === "open" : job.is_active !== false,
    about: job.about || job.description || "",
    requirements: Array.isArray(job.requirements) ? job.requirements : skills,
  };
}
