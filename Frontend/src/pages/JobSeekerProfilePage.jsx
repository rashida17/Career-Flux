import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import {
  Mail,
  UserRound,
  Code2,
  MapPin,
  GraduationCap,
  Briefcase,
  BadgeCheck,
  Award,
  Folder,
  ExternalLink,
  Calendar,
  Pencil,
  Download,
  FileText,
  Eye,
} from "lucide-react";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

const GIRL_PROFILE_PHOTO =
  "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=500&q=80";

const MOCK_PROFILE = {
  full_name: "Ayesha Khan",
  photo: GIRL_PROFILE_PHOTO,
  email: "ayesha@gmail.com",
  location: "Lahore, Pakistan",
  is_fresher: false,
  bio: "Full-stack developer focused on building fast, accessible web apps and turning real projects into measurable impact.",
  skills: [
    {
      _id: "s1",
      skill_name: "React",
      proficiency_level: "Advanced",
      evidence: [
        {
          _id: "e1",
          evidence_title: "Portfolio Website",
          evidence_type: "Project",
          description: "Personal portfolio built with React and Tailwind.",
          proof_link: "https://example.com",
          file_name: "example.com",
        },
      ],
    },
    {
      _id: "s2",
      skill_name: "Node.js",
      proficiency_level: "Intermediate",
      evidence: [
        {
          _id: "e2",
          evidence_title: "Node.js Certification",
          evidence_type: "Certificate",
          description: "Completed an online Node.js course.",
          proof_link: "https://example.com/cert",
          file_name: "node-cert.pdf",
        },
      ],
    },
    {
      _id: "s3",
      skill_name: "MongoDB",
      proficiency_level: "Beginner",
      evidence: [],
    },
  ],
  experience: [
    {
      _id: "x1",
      title: "Frontend Developer",
      company: "TechSoft",
      startYear: 2023,
      endYear: null,
      current: true,
    },
  ],
  education: [
    {
      _id: "d1",
      degree: "BS Computer Science",
      institute: "FAST NUCES",
      startYear: 2019,
      endYear: 2023,
      current: false,
    },
  ],
};

const getAuthToken = () =>
  localStorage.getItem("careerFluxToken") ||
  sessionStorage.getItem("careerFluxToken") ||
  localStorage.getItem("token") ||
  sessionStorage.getItem("token");

function loadSavedProfileData() {
  if (typeof window === "undefined") return MOCK_PROFILE;
  try {
    let merged = { ...MOCK_PROFILE };
    for (const key of [
      "careerflux_jobseeker_profile",
      "jobSeekerProfile",
      "jobseekerProfile",
    ]) {
      const raw = window.localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        merged = { ...merged, ...parsed };
      }
    }
    for (const key of [
      "careerflux_jobseeker_skills",
      "jobSeekerSkills",
      "jobseekerSkills",
    ]) {
      const raw = window.localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        merged.skills = parsed;
      } else if (Array.isArray(parsed?.skills) && parsed.skills.length > 0) {
        merged.skills = parsed.skills;
      }
    }
    return merged;
  } catch {
    return MOCK_PROFILE;
  }
}

function getInitials(name = "") {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("") || "AK"
  );
}

function canOpenProofLink(link) {
  if (!link) return false;
  return (
    /^https?:\/\//i.test(link) ||
    link.startsWith("data:") ||
    link.startsWith("blob:")
  );
}

function openProof(ev) {
  const link = ev?.proof_link;
  if (!link) return { ok: false, message: "No proof link attached." };

  if (link.startsWith("data:")) {
    try {
      const [header, rawBase64] = link.split(",");
      const cleanBase64 = (rawBase64 || "").replace(/\s+/g, "");
      const mimeMatch = header?.match(/data:(.*?);base64/);
      const mimeType = mimeMatch ? mimeMatch[1] : "application/octet-stream";

      const byteCharacters = atob(cleanBase64);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }

      const blob = new Blob([new Uint8Array(byteNumbers)], { type: mimeType });
      const blobUrl = URL.createObjectURL(blob);
      const opened = window.open(blobUrl, "_blank", "noopener,noreferrer");
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
      if (!opened) {
        return {
          ok: false,
          message: "Popup blocked. Please allow popups to view proof.",
        };
      }
      return { ok: true };
    } catch (err) {
      console.error("Could not open proof file:", err);
      return { ok: false, message: "Unable to open proof attachment." };
    }
  }

  if (/^https?:\/\//i.test(link) || link.startsWith("blob:")) {
    const opened = window.open(link, "_blank", "noopener,noreferrer");
    if (!opened) {
      return {
        ok: false,
        message: "Popup blocked. Please allow popups to view proof.",
      };
    }
    return { ok: true };
  }

  return { ok: false, message: "Unsupported proof link format." };
}

function formatPeriod(startYear, endYear, current) {
  if (!startYear && !endYear && !current) return "";
  const endLabel = current ? "Present" : endYear || "N/A";
  return `${startYear || ""} – ${endLabel}`.trim();
}

function buildStandaloneAtsHtml(title, bodyHtml) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>${title}</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
    <script src="https://cdn.tailwindcss.com"></script>
    <style>
      @page { size: A4; margin: 12mm 14mm; }
      body {
        font-family: "Plus Jakarta Sans", Inter, sans-serif;
        background: #ffffff;
        color: #1c1917;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
    </style>
  </head>
  <body>
    <div style="max-width: 780px; margin: 0 auto;">
      ${bodyHtml}
    </div>
    <script>
      window.onload = function () {
        setTimeout(function () {
          window.focus();
          window.print();
        }, 350);
      };
    </script>
  </body>
</html>`;
}

function AtsCvDocument({
  profile,
  skills,
  experience,
  education,
  evidenceItems,
  sheetRef,
  onOpenProof,
}) {
  return (
    <div
      ref={sheetRef}
      style={{ fontFamily: '"Plus Jakarta Sans", Inter, sans-serif' }}
      className="mx-auto w-full max-w-[820px] rounded-2xl border border-stone-200 bg-white px-6 py-8 text-stone-900 shadow-2xs sm:px-10 sm:py-9"
    >
      <header className="border-b-2 border-[#c84b31] pb-4 text-center">
        <h1 className="text-2xl font-extrabold uppercase tracking-[0.05em] text-stone-950">
          {profile.full_name || "Candidate Name"}
        </h1>

        <p className="mt-1.5 text-xs font-medium text-stone-600">
          {[profile.email, profile.location].filter(Boolean).join("  |  ")}
        </p>
      </header>

      <section className="mt-5">
        <h2 className="border-l-3 border-[#c84b31] bg-[#fdf4f2] px-3 py-1.5 text-xs font-extrabold uppercase tracking-[0.12em] text-[#942e1a]">
          Summary
        </h2>
        <p className="mt-2.5 px-1 text-[13px] leading-relaxed text-stone-800">
          {profile.bio ||
            "Motivated professional focused on delivering practical results."}
        </p>
      </section>

      <section className="mt-5">
        <h2 className="border-l-3 border-[#c84b31] bg-[#fdf4f2] px-3 py-1.5 text-xs font-extrabold uppercase tracking-[0.12em] text-[#942e1a]">
          Work Experience
        </h2>
        {experience.length > 0 ? (
          <div className="mt-3 space-y-3 px-1">
            {experience.map((exp, idx) => (
              <div key={exp._id || idx}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-[13.5px] font-bold text-stone-950">
                    {exp.title}
                    {exp.company ? (
                      <span className="font-semibold text-stone-700">
                        , {exp.company}
                      </span>
                    ) : null}
                  </p>
                  <span className="text-xs font-semibold text-stone-600">
                    {formatPeriod(exp.startYear, exp.endYear, exp.current)}
                  </span>
                </div>
                {exp.description && (
                  <p className="mt-1 text-xs leading-relaxed text-stone-700">
                    {exp.description}
                  </p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-2.5 px-1 text-[13px] text-stone-700">
            {profile.is_fresher
              ? "Fresher / Early-Career Candidate"
              : "No work experience listed."}
          </p>
        )}
      </section>

      <section className="mt-5">
        <h2 className="border-l-3 border-[#c84b31] bg-[#fdf4f2] px-3 py-1.5 text-xs font-extrabold uppercase tracking-[0.12em] text-[#942e1a]">
          Education
        </h2>
        {education.length > 0 ? (
          <div className="mt-3 space-y-2.5 px-1">
            {education.map((edu, idx) => (
              <div key={edu._id || idx}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-[13.5px] font-bold text-stone-950">
                    {edu.degree}
                  </p>
                  <span className="text-xs font-semibold text-stone-600">
                    {formatPeriod(edu.startYear, edu.endYear, edu.current)}
                  </span>
                </div>
                {edu.institute && (
                  <p className="text-xs font-medium text-stone-700">
                    {edu.institute}
                  </p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-2.5 px-1 text-[13px] text-stone-700">
            No education listed.
          </p>
        )}
      </section>

      <section className="mt-5">
        <h2 className="border-l-3 border-[#c84b31] bg-[#fdf4f2] px-3 py-1.5 text-xs font-extrabold uppercase tracking-[0.12em] text-[#942e1a]">
          Key Skills
        </h2>
        {skills.length > 0 ? (
          <ul className="mt-3 grid list-disc grid-cols-1 gap-x-6 gap-y-1.5 px-4 text-[13px] text-stone-800 sm:grid-cols-2 md:grid-cols-3">
            {skills.map((skill, idx) => (
              <li key={skill._id || skill.skill_name || idx}>
                <span className="font-semibold text-stone-900">
                  {skill.skill_name}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2.5 px-1 text-[13px] text-stone-700">
            No skills added yet.
          </p>
        )}
      </section>

      {evidenceItems.length > 0 && (
        <section className="mt-5">
          <h2 className="border-l-3 border-[#c84b31] bg-[#fdf4f2] px-3 py-1.5 text-xs font-extrabold uppercase tracking-[0.12em] text-[#942e1a]">
            Projects &amp; Certifications
          </h2>
          <ul className="mt-3 list-disc space-y-2 px-4 text-[13px] text-stone-800">
            {evidenceItems.map((ev, idx) => {
              const openable = canOpenProofLink(ev.proof_link);
              return (
                <li key={ev._id || idx} className="leading-relaxed">
                  <span className="font-bold text-stone-950">
                    {ev.evidence_title}
                  </span>
                  <span className="text-xs font-medium text-stone-600">
                    {" "}
                    — {ev.evidence_type || "Evidence"} ({ev.skillName})
                  </span>
                  {ev.description && (
                    <span className="text-stone-700">: {ev.description}</span>
                  )}
                  {openable && onOpenProof && (
                    <button
                      type="button"
                      onClick={() => onOpenProof(ev)}
                      className="ml-2 inline-flex items-center gap-0.5 text-xs font-semibold text-[#c84b31] hover:underline"
                    >
                      <ExternalLink size={11} />
                      <span>{ev.file_name || "Proof"}</span>
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

export default function JobSeekerProfilePage({
  user: propUser,
  role = "jobseeker",
  onNavigate: propOnNavigate,
}) {
  const outlet = useOutletContext() || {};
  const routerNavigate = useNavigate();
  const user = propUser || outlet.user || { name: "Ayesha Khan" };

  const handleNavigate = (tab) => {
    if (typeof propOnNavigate === "function") {
      propOnNavigate(tab);
      return;
    }
    if (typeof outlet.onNavigate === "function") {
      outlet.onNavigate(tab);
      return;
    }
    if (tab === "My Profile") routerNavigate("/jobseekerdashboard/profile");
    else if (tab === "My Skills") routerNavigate("/jobseekerdashboard/skills");
  };

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [imgError, setImgError] = useState(false);
  const [selectedSkillName, setSelectedSkillName] = useState(null);
  const [viewMode, setViewMode] = useState("profile");
  const [isDownloading, setIsDownloading] = useState(false);

  const atsSheetRef = useRef(null);

  useEffect(() => {
    let active = true;

    const fetchResumeProfile = async () => {
      setLoading(true);
      setError("");
      try {
        const token = getAuthToken();
        if (!token) {
          if (active) {
            setProfile(loadSavedProfileData());
            setLoading(false);
          }
          return;
        }

        const res = await fetch(
          `${API_BASE_URL}/api/jobseeker/skills/public-profile/me`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.message || "Failed to load resume profile.");
        }

        if (active && data.profile) {
          setProfile(data.profile);
        }
      } catch (err) {
        console.error("Failed to fetch resume profile:", err);
        if (active) {
          setProfile(loadSavedProfileData());
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchResumeProfile();
    return () => {
      active = false;
    };
  }, []);

  const skills = profile?.skills || [];
  const experience = profile?.experience || [];
  const education = profile?.education || [];

  useEffect(() => {
    if (!selectedSkillName && skills.length > 0) {
      setSelectedSkillName(skills[0].skill_name);
    }
  }, [skills, selectedSkillName]);

  const selectedSkill = useMemo(
    () =>
      skills.find((skill) => skill.skill_name === selectedSkillName) || null,
    [skills, selectedSkillName]
  );

  const selectedProofs = selectedSkill?.evidence || [];

  const evidenceItems = useMemo(() => {
    const list = [];
    for (const sk of skills) {
      for (const ev of sk.evidence || []) {
        list.push({ ...ev, skillName: sk.skill_name });
      }
    }
    return list;
  }, [skills]);

  const handleOpenProof = (ev) => {
    openProof(ev);
  };

  const handleDownloadAtsPdf = async () => {
    const activeProfile = profile || loadSavedProfileData();
    setIsDownloading(true);

    const safeName = `${
      (activeProfile.full_name || "Candidate")
        .trim()
        .replace(/[^a-zA-Z0-9]+/g, "_")
        .replace(/^_|_$/g, "") || "Candidate"
    }_ATS_CV.pdf`;

    try {
      if (viewMode !== "ats") {
        setViewMode("ats");
        await new Promise((r) => setTimeout(r, 150));
      }

      const sheetEl = atsSheetRef.current;
      if (!sheetEl) return;

      const html2pdfMod = await import(/* @vite-ignore */ "html2pdf.js").catch(
        () => null
      );
      const html2pdf = html2pdfMod?.default || html2pdfMod;

      if (typeof html2pdf === "function") {
        try {
          await html2pdf()
            .set({
              margin: [10, 12, 10, 12],
              filename: safeName,
              image: { type: "jpeg", quality: 0.98 },
              html2canvas: { scale: 2, useCORS: true, letterRendering: true },
              jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
            })
            .from(sheetEl)
            .save();
          return;
        } catch {
          // Fall through to print dialog
        }
      }

      const htmlDoc = buildStandaloneAtsHtml(safeName, sheetEl.innerHTML);
      const printWin = window.open("", "_blank", "width=880,height=1080");
      if (printWin) {
        printWin.document.open();
        printWin.document.write(htmlDoc);
        printWin.document.close();
      }
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div
      data-role={role}
      data-user={user?.name || ""}
      style={{
        fontFamily: 'var(--font-sans, "Plus Jakarta Sans", Inter, sans-serif)',
      }}
      className="mx-auto max-w-6xl space-y-5 font-sans text-stone-900"
    >
      {/* ACTION BAR */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-stone-200/90 bg-white px-4 py-3 shadow-2xs sm:flex-row sm:items-center">
        <div className="inline-flex rounded-xl border border-stone-200 bg-[#faf8f5] p-1">
          <button
            type="button"
            onClick={() => setViewMode("profile")}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              viewMode === "profile"
                ? "bg-white text-stone-900 shadow-2xs"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            <Eye size={13} className="text-[#c84b31]" />
            <span>Profile</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode("ats")}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              viewMode === "ats"
                ? "bg-white text-stone-900 shadow-2xs"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            <FileText size={13} className="text-[#c84b31]" />
            <span>ATS CV Format</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleNavigate("My Profile")}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 transition-colors hover:bg-[#faf8f5]"
          >
            <Pencil size={13} className="text-[#c84b31]" />
            <span>Edit Profile</span>
          </button>

          <button
            type="button"
            disabled={isDownloading}
            onClick={handleDownloadAtsPdf}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#c84b31] px-4 py-2 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-[#b03b23] disabled:opacity-60"
          >
            <Download size={13} />
            <span>{isDownloading ? "Preparing PDF..." : "Download ATS PDF"}</span>
          </button>
        </div>
      </div>

      {loading && (
        <div className="space-y-4">
          <div className="h-28 animate-pulse rounded-2xl border border-stone-200 bg-white" />
          <div className="h-72 animate-pulse rounded-2xl border border-stone-200 bg-white" />
        </div>
      )}

      {!loading && error && (
        <div className="rounded-2xl border border-rose-200 bg-white p-6 text-center">
          <p className="text-sm font-semibold text-rose-700">{error}</p>
        </div>
      )}

      {!loading && !error && profile && (
        <>
          {viewMode === "ats" ? (
            <AtsCvDocument
              profile={profile}
              skills={skills}
              experience={experience}
              education={education}
              evidenceItems={evidenceItems}
              sheetRef={atsSheetRef}
              onOpenProof={handleOpenProof}
            />
          ) : (
            <div className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-2xs sm:p-7">
              <div className="flex flex-col gap-4 pb-6 sm:flex-row sm:items-center">
                <div className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#f8cfc7] bg-[#faf8f5] text-2xl font-extrabold text-[#c84b31]">
                  {profile.photo && !imgError ? (
                    <img
                      src={profile.photo}
                      alt={profile.full_name}
                      onError={() => setImgError(true)}
                      className="h-full w-full object-cover object-top"
                    />
                  ) : (
                    <span>{getInitials(profile.full_name)}</span>
                  )}
                </div>

                <div className="min-w-0">
                  <h1 className="text-2xl font-extrabold tracking-tight text-stone-900">
                    {profile.full_name || "JobSeeker Name"}
                  </h1>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs font-medium text-stone-700 sm:text-sm">
                    {profile.email && (
                      <span className="inline-flex items-center gap-1.5">
                        <Mail size={14} className="text-[#c84b31]" />
                        <span>{profile.email}</span>
                      </span>
                    )}
                    {profile.location && (
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin size={14} className="text-[#c84b31]" />
                        <span>{profile.location}</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 border-t border-stone-200/80 pt-6 lg:grid-cols-12 lg:gap-8">
                <div className="space-y-6 lg:col-span-7">
                  <section>
                    <h2 className="flex items-center gap-2 text-base font-extrabold text-stone-900">
                      <UserRound size={17} className="text-[#c84b31]" />
                      <span>About Me</span>
                    </h2>
                    <p className="mt-2.5 text-sm leading-relaxed text-stone-600">
                      {profile.bio ||
                        "Building practical skills, shipping real work, and ready to bring energy to a great team."}
                    </p>
                  </section>

                  <section className="border-t border-stone-200/80 pt-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="flex items-center gap-2 text-base font-extrabold text-stone-900">
                        <Code2 size={17} className="text-[#c84b31]" />
                        <span>Skills</span>
                      </h2>
                      <span className="text-xs text-stone-400">
                        Click a skill to view projects &amp; certifications
                      </span>
                    </div>

                    {skills.length === 0 ? (
                      <p className="mt-3 text-sm text-stone-500">
                        No skills added yet.
                      </p>
                    ) : (
                      <>
                        <div className="mt-3.5 flex flex-wrap gap-2.5">
                          {skills.map((skill, idx) => {
                            const isSelected = selectedSkillName
                              ? selectedSkillName === skill.skill_name
                              : idx === 0;

                            return (
                              <button
                                key={skill._id || skill.skill_name || idx}
                                type="button"
                                onClick={() =>
                                  setSelectedSkillName(
                                    selectedSkillName === skill.skill_name
                                      ? null
                                      : skill.skill_name
                                  )
                                }
                                className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-bold tracking-wide transition-colors ${
                                  isSelected
                                    ? "bg-[#c84b31] text-white shadow-2xs"
                                    : "border border-stone-200 bg-[#faf8f5] text-stone-800 hover:border-[#c84b31]/50 hover:bg-white"
                                }`}
                              >
                                {skill.skill_name}
                              </button>
                            );
                          })}
                        </div>

                        {selectedSkill && (
                          <div className="mt-5 border-t border-stone-200/80 pt-4">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-extrabold uppercase tracking-wider text-[#c84b31]">
                                {selectedSkill.skill_name} Highlights
                              </span>
                              {selectedProofs.length > 0 && (
                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                                  <BadgeCheck size={14} />
                                  {selectedProofs.length}{" "}
                                  {selectedProofs.length === 1
                                    ? "Proof Item"
                                    : "Proof Items"}
                                </span>
                              )}
                            </div>

                            {selectedProofs.length > 0 ? (
                              <div className="mt-3 divide-y divide-stone-200/70 rounded-xl border border-stone-200/80 bg-[#faf8f5]/80 px-4">
                                {selectedProofs.map((ev, idx) => {
                                  const Icon =
                                    ev.evidence_type === "Certificate"
                                      ? Award
                                      : Folder;
                                  const openable = canOpenProofLink(ev.proof_link);

                                  return (
                                    <div
                                      key={ev._id || idx}
                                      className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"
                                    >
                                      <div className="space-y-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                          <Icon
                                            size={13}
                                            className="shrink-0 text-[#c84b31]"
                                          />
                                          <span className="text-xs font-bold text-stone-900 sm:text-sm">
                                            {ev.evidence_title}
                                          </span>
                                          <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-stone-600 ring-1 ring-stone-200/80">
                                            {ev.evidence_type}
                                          </span>
                                        </div>
                                        {ev.description && (
                                          <p className="text-xs leading-relaxed text-stone-600">
                                            {ev.description}
                                          </p>
                                        )}
                                      </div>

                                      {openable ? (
                                        <button
                                          type="button"
                                          onClick={() => handleOpenProof(ev)}
                                          className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-xs font-semibold text-[#c84b31] ring-1 ring-stone-200/80 transition hover:bg-[#fdf4f2]"
                                        >
                                          <ExternalLink size={12} />
                                          <span>
                                            {ev.file_name || ev.proof_link}
                                          </span>
                                        </button>
                                      ) : ev.file_name ? (
                                        <span className="text-xs text-stone-500">
                                          {ev.file_name}
                                        </span>
                                      ) : null}
                                    </div>
                                  );
                                })}
                              </div>
                            ) : (
                              <p className="mt-2.5 text-xs text-stone-600">
                                No project or certification added for{" "}
                                <span className="font-semibold text-stone-900">
                                  {selectedSkill.skill_name}
                                </span>{" "}
                                yet.
                              </p>
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </section>
                </div>

                <div className="space-y-6 border-t border-stone-200/80 pt-6 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
                  <section>
                    <h2 className="flex items-center gap-2 text-base font-extrabold text-stone-900">
                      <Briefcase size={17} className="text-[#c84b31]" />
                      <span>Experience</span>
                    </h2>

                    {profile.is_fresher && experience.length === 0 ? (
                      <div className="mt-3.5 rounded-xl border border-stone-200/80 bg-[#faf8f5] p-4 text-xs leading-relaxed text-stone-600">
                        Starting fresh with{" "}
                        <span className="font-semibold text-stone-900">
                          strong foundations and drive
                        </span>{" "}
                        —ready to turn hands-on work into real experience.
                      </div>
                    ) : experience.length > 0 ? (
                      <div className="mt-3.5 divide-y divide-stone-200/70">
                        {experience.map((exp, idx) => (
                          <div
                            key={exp._id || idx}
                            className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
                          >
                            <div className="flex items-start gap-3">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-stone-200 bg-[#faf8f5] text-xs font-extrabold text-stone-900">
                                {(exp.company || "C").charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <p className="text-sm font-bold text-stone-900">
                                  {exp.title}
                                </p>
                                <p className="text-xs font-medium text-stone-600">
                                  {exp.company}
                                </p>
                              </div>
                            </div>
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#faf8f5] px-2.5 py-1 text-[11px] font-medium text-stone-600 ring-1 ring-stone-200/80">
                              <Calendar size={11} />
                              {formatPeriod(
                                exp.startYear,
                                exp.endYear,
                                exp.current
                              )}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-3 text-xs text-stone-500">
                        No formal roles listed yet.
                      </p>
                    )}
                  </section>

                  <section className="border-t border-stone-200/80 pt-6">
                    <h2 className="flex items-center gap-2 text-base font-extrabold text-stone-900">
                      <GraduationCap size={17} className="text-[#c84b31]" />
                      <span>Education</span>
                    </h2>

                    {education.length > 0 ? (
                      <div className="mt-3.5 divide-y divide-stone-200/70">
                        {education.map((edu, idx) => (
                          <div
                            key={edu._id || idx}
                            className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
                          >
                            <div className="flex items-start gap-3">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-stone-200 bg-[#faf8f5] text-[#c84b31]">
                                <GraduationCap size={16} />
                              </div>
                              <div>
                                <p className="text-sm font-bold text-stone-900">
                                  {edu.degree}
                                </p>
                                <p className="text-xs font-medium text-stone-600">
                                  {edu.institute}
                                </p>
                              </div>
                            </div>
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#faf8f5] px-2.5 py-1 text-[11px] font-medium text-stone-600 ring-1 ring-stone-200/80">
                              <Calendar size={11} />
                              {formatPeriod(
                                edu.startYear,
                                edu.endYear,
                                edu.current
                              )}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-3 text-xs text-stone-500">
                        No education listed yet.
                      </p>
                    )}
                  </section>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}