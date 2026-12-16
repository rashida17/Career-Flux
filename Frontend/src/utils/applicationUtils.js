export const getImageUrl = (url) => {
  if (!url || typeof url !== "string") return "";
  return url.trim();
};

export const normalizeApplication = (item) => {
  const rawJob =
    item?.job && typeof item.job === "object"
      ? item.job
      : {};

  const rawCompany =
    item?.company && typeof item.company === "object"
      ? item.company
      : {};

  const backendStatus = item?.status || "New";

  const statusMap = {
    New: "Applied",
    Applied: "Applied",
    "Under Review": "Under Review",
    Shortlisted: "Shortlisted",
    Accepted: "Accepted",
    Rejected: "Rejected",
    Withdrawn: "Withdrawn",
  };

  const jobId =
    item?.jobId ||
    item?.job_id ||
    rawJob.job_id ||
    rawJob._id ||
    rawJob.id ||
    "";

  const jobTitle =
    rawJob.job_title ||
    rawJob.title ||
    item?.jobTitle ||
    item?.job_title ||
    (typeof item?.job === "string" ? item.job : "") ||
    "Job no longer available";

  const companyName =
    rawCompany.company_name ||
    rawCompany.companyName ||
    rawCompany.name ||
    item?.companyName ||
    item?.company_name ||
    (typeof item?.company === "string" ? item.company : "") ||
    "Company";

  const companyLogo = getImageUrl(
    rawCompany.logo ||
    rawCompany.logoUrl ||
    rawCompany.logo_url ||
    rawCompany.companyLogo ||
    rawCompany.company_logo ||
    item?.companyLogo ||
    item?.companyLogoUrl ||
    item?.company_logo ||
    item?.logo ||
    ""
  );

  const jobDescription =
    rawJob.description ||
    rawJob.jobDescription ||
    rawJob.job_description ||
    item?.jobDescription ||
    item?.job_description ||
    item?.description ||
    "";

  const appliedAt =
    item?.appliedAt ||
    item?.applied_date ||
    item?.createdAt ||
    item?.created_at ||
    "";

  const requiredSkills =
    rawJob.required_skills ||
    rawJob.skills ||
    item?.skills ||
    [];

  return {
    application_id: String(
      item?.application_id ||
      item?.id ||
      item?._id ||
      ""
    ),

    status: statusMap[backendStatus] || backendStatus,

    applied_date: appliedAt,

    updated_at:
      item?.updated_at ||
      item?.updatedAt ||
      item?.updated_at ||
      appliedAt,

    job: {
      job_id: String(jobId),

      job_title: jobTitle,

      description: jobDescription,

      location:
        rawJob.location ||
        item?.location ||
        "Not specified",

      experience_required:
        rawJob.experience_required ||
        rawJob.experienceRequired ||
        rawJob.experience ||
        item?.experienceRequired ||
        item?.jobExperience ||
        item?.experience ||
        "Not specified",

      qualification:
        rawJob.qualification ||
        item?.qualification ||
        "Not specified",

      job_type:
        rawJob.jobType ||
        rawJob.job_type ||
        item?.jobType ||
        item?.job_type ||
        "",

      work_mode:
        rawJob.workMode ||
        rawJob.work_mode ||
        item?.workMode ||
        item?.work_mode ||
        "",

      salary:
        rawJob.salary ||
        item?.salary ||
        "",

      vacancies:
        rawJob.vacancies ||
        item?.vacancies ||
        "",

      deadline:
        rawJob.deadline ||
        item?.deadline ||
        null,

      is_active:
        rawJob.is_active !== undefined
          ? rawJob.is_active
          : rawJob.status
            ? rawJob.status === "open"
            : true,

      required_skills: Array.isArray(requiredSkills)
        ? requiredSkills
        : [],
    },

    company: {
      company_name: companyName,

      logo: companyLogo,

      industry:
        rawCompany.industry ||
        rawCompany.category ||
        item?.companyIndustry ||
        "",

      location:
        rawCompany.location ||
        rawCompany.address ||
        "",

      website:
        rawCompany.website ||
        rawCompany.websiteUrl ||
        "",

      employer_id:
        rawCompany.employer_id ||
        rawCompany.employerId ||
        item?.employer ||
        item?.employer_id ||
        "",
    },

    name:
      item?.name ||
      item?.applicantName ||
      "",

    email:
      item?.email ||
      item?.applicantEmail ||
      "",

    image:
      item?.image ||
      item?.profileImage ||
      "",

    university:
      item?.university ||
      "Not specified",

    experience:
      item?.experience ||
      "Not specified",

    interview:
      item?.interview ||
      null,
  };
};

export const formatDate = (dateStr) => {
  if (!dateStr) return "Not available";

  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

export const formatDateTime = (dateStr) => {
  if (!dateStr) return "";

  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "";

  return (
    date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    }) +
    " · " +
    date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    })
  );
};
