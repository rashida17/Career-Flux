
import { useEffect, useMemo, useState } from "react";
import {
  useNavigate,
  useOutletContext,
  useSearchParams,
} from "react-router-dom";
import {
  Mail,
  Phone,
  MapPin,
  ExternalLink,
  Pencil,
  Download,
} from "lucide-react";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

const EMPTY_PROFILE = {
  full_name: "",
  photo: "",
  email: "",
  phone_code: "",
  phone_number: "",
  country: "",
  city: "",
  location: "",
  address: "",
  target_role: "",
  is_fresher: false,
  bio: "",
  skills: [],
  experience: [],
  education: [],
};

const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const getAuthToken = () =>
  localStorage.getItem("careerFluxToken") ||
  sessionStorage.getItem("careerFluxToken") ||
  localStorage.getItem("token") ||
  sessionStorage.getItem("token");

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
      const mimeType = mimeMatch
        ? mimeMatch[1]
        : "application/octet-stream";

      const byteCharacters = atob(cleanBase64);
      const byteNumbers = new Array(byteCharacters.length);

      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }

      const blob = new Blob([new Uint8Array(byteNumbers)], {
        type: mimeType,
      });

      const blobUrl = URL.createObjectURL(blob);
      const opened = window.open(
        blobUrl,
        "_blank",
        "noopener,noreferrer"
      );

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
      return {
        ok: false,
        message: "Unable to open proof attachment.",
      };
    }
  }

  if (/^https?:\/\//i.test(link) || link.startsWith("blob:")) {
    const opened = window.open(
      link,
      "_blank",
      "noopener,noreferrer"
    );

    if (!opened) {
      return {
        ok: false,
        message: "Popup blocked. Please allow popups to view proof.",
      };
    }

    return { ok: true };
  }

  return {
    ok: false,
    message: "Unsupported proof link format.",
  };
}

/* "2021-03-01" -> "Mar 2021" */
function formatMonthYear(iso) {
  if (!iso) return "";

  const [year, month] = String(iso).split("-");
  if (!year) return "";

  const idx = Number(month) - 1;

  return idx >= 0 && idx < 12
    ? `${MONTHS_SHORT[idx]} ${year}`
    : year;
}

/* Works with the new date fields and with old year-only data */
function formatPeriod(item = {}) {
  const start = item.startDate
    ? formatMonthYear(item.startDate)
    : item.startYear || "";

  const end = item.current
    ? "Present"
    : item.endDate
    ? formatMonthYear(item.endDate)
    : item.endYear || "";

  if (!start && !end) return "";

  return `${start} – ${end || "N/A"}`.trim();
}

function getLocationText(profile) {
  return [profile.city || profile.location, profile.country]
    .filter(Boolean)
    .join(", ");
}

function getPhoneText(profile) {
  if (!profile.phone_number) return "";

  return `${profile.phone_code || ""} ${profile.phone_number}`.trim();
}

function toBullets(text = "") {
  return String(text)
    .split(/\n+/)
    .map((line) => line.replace(/^[•\-*\s]+/, "").trim())
    .filter(Boolean);
}

/* ====================================================================== */
/*  PROFILE VIEW  (sidebar + resume column, terracotta theme)              */
/*  Only shows what the person entered. Sections with no data are hidden.  */
/* ====================================================================== */

function SidebarHeading({ children }) {
  return (
    <h2 className="mb-3 border-b border-[#c84b31]/40 pb-1.5 text-[13px] font-extrabold uppercase tracking-[0.14em] text-[#942e1a]">
      {children}
    </h2>
  );
}

function MainHeading({ children }) {
  return (
    <h2 className="mb-4 border-b-2 border-[#c84b31] pb-1.5 text-base font-extrabold uppercase tracking-[0.16em] text-stone-900">
      {children}
    </h2>
  );
}

function ProfileView({
  profile,
  skills,
  experience,
  education,
  certifications,
  projects,
  onOpenProof,
  isReadOnly = false,
}) {
  const [imgError, setImgError] = useState(false);

  const hasPhoto = Boolean(profile.photo) && !imgError;

  const contactItems = [
    { icon: Phone, text: getPhoneText(profile) },
    { icon: Mail, text: profile.email },
    {
      icon: MapPin,
      text: [profile.address, getLocationText(profile)]
        .filter(Boolean)
        .join(", "),
    },
  ].filter((item) => item.text);

  const hasEducation = education.some(
    (e) => e.institute || e.degree
  );

  const hasExperience = experience.some(
    (e) => e.title || e.company
  );

  const hasSidebarContent =
    hasPhoto ||
    contactItems.length > 0 ||
    skills.length > 0 ||
    hasEducation ||
    certifications.length > 0;

  const isEmpty =
    !hasSidebarContent &&
    !profile.full_name &&
    !profile.target_role &&
    !profile.bio &&
    !hasExperience &&
    projects.length === 0;

  if (isEmpty) {
    return (
      <div className="rounded-3xl border border-stone-200/90 bg-white p-10 text-center shadow-2xs">
        <p className="text-sm font-semibold text-stone-700">
          Your profile is empty.
        </p>

        <p className="mt-1 text-xs text-stone-500">
          {isReadOnly
            ? "This user's profile information is not available."
            : "Click Edit Profile to add your details and they will appear here."}
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-3xl border border-stone-200/90 bg-white shadow-2xs">
      <div
        className={`grid grid-cols-1 ${
          hasSidebarContent ? "md:grid-cols-[17rem_1fr]" : ""
        }`}
      >
        {/* ---------------- Sidebar ---------------- */}
        {hasSidebarContent && (
          <aside className="bg-[#fdf4f2]">
            {hasPhoto && (
              <img
                src={profile.photo}
                alt={profile.full_name || "Profile photo"}
                onError={() => setImgError(true)}
                className="aspect-[4/5] w-full object-cover object-top"
              />
            )}

            <div
              className={`space-y-7 px-6 pb-9 ${
                hasPhoto ? "pt-7" : "pt-9"
              }`}
            >
              {contactItems.length > 0 && (
                <section>
                  <SidebarHeading>
                    Contact Information
                  </SidebarHeading>

                  <ul className="space-y-2.5 text-xs font-medium text-stone-800">
                    {contactItems.map(({ icon: Icon, text }) => (
                      <li
                        key={text}
                        className="flex items-start gap-2.5"
                      >
                        <Icon
                          size={14}
                          className="mt-0.5 shrink-0 text-[#c84b31]"
                        />

                        <span className="break-words">{text}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {hasEducation && (
                <section>
                  <SidebarHeading>Education</SidebarHeading>

                  <div className="space-y-4">
                    {education
                      .filter((edu) => edu.institute || edu.degree)
                      .map((edu, idx) => (
                        <div key={edu._id || idx}>
                          {formatPeriod(edu) && (
                            <p className="text-[11px] font-semibold text-stone-500">
                              {formatPeriod(edu)}
                            </p>
                          )}

                          {edu.institute && (
                            <p className="text-xs font-bold text-stone-900">
                              {edu.institute}
                            </p>
                          )}

                          {edu.degree && (
                            <p className="text-xs text-stone-700">
                              {edu.degree}
                            </p>
                          )}
                        </div>
                      ))}
                  </div>
                </section>
              )}

              {skills.length > 0 && (
                <section>
                  <SidebarHeading>Skills</SidebarHeading>

                  <ul className="space-y-1.5 text-xs font-medium text-stone-800">
                    {skills.map((skill, idx) => (
                      <li
                        key={skill._id || skill.skill_name || idx}
                        className="flex items-start gap-2.5"
                      >
                        <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#c84b31]" />

                        {skill.skill_name}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {certifications.length > 0 && (
                <section>
                  <SidebarHeading>Certifications</SidebarHeading>

                  <ul className="space-y-2 text-xs text-stone-800">
                    {certifications.map((ev, idx) => (
                      <li
                        key={ev._id || idx}
                        className="flex items-start gap-2.5"
                      >
                        <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#c84b31]" />

                        <span className="leading-snug">
                          {ev.evidence_title}

                          {canOpenProofLink(ev.proof_link) && (
                            <button
                              type="button"
                              onClick={() => onOpenProof(ev)}
                              aria-label={`Open ${ev.evidence_title}`}
                              className="ml-1.5 inline-flex cursor-pointer align-middle text-[#c84b31] hover:text-[#942e1a]"
                            >
                              <ExternalLink size={11} />
                            </button>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          </aside>
        )}

        {/* ---------------- Main column ---------------- */}
        <div className="min-w-0 px-6 py-9 md:px-10">
          {(profile.full_name || profile.target_role) && (
            <header className="mb-8">
              {profile.full_name && (
                <h1 className="text-2xl font-extrabold uppercase leading-tight tracking-tight text-stone-950">
                  {profile.full_name}
                </h1>
              )}

              {profile.target_role && (
                <p className="mt-2 text-base font-semibold text-[#c84b31]">
                  {profile.target_role}
                </p>
              )}
            </header>
          )}

          <div className="space-y-8">
            {profile.bio && (
              <section>
                <MainHeading>Professional Summary</MainHeading>

                <p className="text-sm leading-relaxed text-stone-700">
                  {profile.bio}
                </p>
              </section>
            )}

            {(hasExperience || profile.is_fresher) && (
              <section>
                <MainHeading>Work Experience</MainHeading>

                {hasExperience ? (
                  <div className="space-y-5">
                    {experience
                      .filter((exp) => exp.title || exp.company)
                      .map((exp, idx) => (
                        <div key={exp._id || idx}>
                          {[formatPeriod(exp), exp.company].some(Boolean) && (
                            <p className="text-[11px] font-semibold text-stone-500">
                              {[formatPeriod(exp), exp.company]
                                .filter(Boolean)
                                .join("  |  ")}
                            </p>
                          )}

                          {exp.title && (
                            <p className="text-[13.5px] font-bold text-stone-900">
                              {exp.title}
                            </p>
                          )}

                          {toBullets(exp.description).length > 0 && (
                            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs leading-relaxed text-stone-700">
                              {toBullets(exp.description).map(
                                (line, i) => (
                                  <li key={i}>{line}</li>
                                )
                              )}
                            </ul>
                          )}
                        </div>
                      ))}
                  </div>
                ) : (
                  <p className="text-xs text-stone-600">
                    Fresher / early-career candidate.
                  </p>
                )}
              </section>
            )}

            {projects.length > 0 && (
              <section>
                <MainHeading>Projects</MainHeading>

                <div className="space-y-4">
                  {projects.map((ev, idx) => (
                    <div key={ev._id || idx}>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <p className="text-[13.5px] font-bold text-stone-900">
                          {ev.evidence_title}
                        </p>

                        {ev.skillName && (
                          <span className="rounded-full bg-[#fdf4f2] px-2.5 py-0.5 text-[11px] font-semibold text-[#942e1a] ring-1 ring-[#f8cfc7]">
                            {ev.skillName}
                          </span>
                        )}

                        {canOpenProofLink(ev.proof_link) && (
                          <button
                            type="button"
                            onClick={() => onOpenProof(ev)}
                            className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#c84b31] hover:underline"
                          >
                            <ExternalLink size={12} />
                            <span>{ev.file_name || "View"}</span>
                          </button>
                        )}
                      </div>

                      {ev.description && (
                        <p className="mt-1 text-xs leading-relaxed text-stone-700">
                          {ev.description}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ====================================================================== */
/*  DIRECT PDF DOWNLOAD (jsPDF, no print dialog, no page overlay)          */
/*  Install once:  npm install jspdf                                       */
/* ====================================================================== */

const PDF = {
  W: 210,
  H: 297,
  SIDE_W: 62,
  TOP: 16,
  BOTTOM: 283,
  PHOTO_H: 78,
};

const PDF_COLORS = {
  terracotta: [200, 75, 49],
  dark: [148, 46, 26],
  tint: [253, 244, 242],
  ink: [28, 25, 23],
  body: [68, 64, 60],
  muted: [120, 113, 108],
};

/* The built-in PDF fonts only cover Latin characters */
const pdfClean = (t) =>
  String(t ?? "")
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2022/g, "-")
    .replace(/[^\x20-\xFF\n]/g, "?");

/* Crop the photo to the sidebar shape (same as object-cover on screen) */
function loadCoverImage(src, ratio) {
  return new Promise((resolve) => {
    const img = new Image();

    img.crossOrigin = "anonymous";

    img.onload = () => {
      try {
        const w = 800;
        const h = Math.round(w / ratio);

        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;

        const ctx = canvas.getContext("2d");
        const scale = Math.max(w / img.width, h / img.height);

        const dw = img.width * scale;
        const dh = img.height * scale;

        ctx.drawImage(img, (w - dw) / 2, 0, dw, dh);

        resolve(canvas.toDataURL("image/jpeg", 0.9));
      } catch {
        resolve(null);
      }
    };

    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function buildCvPdf(profile, data) {
  const {
    skills,
    experience,
    education,
    certifications,
    projects,
  } = data;

  const { jsPDF } = await import("jspdf");

  const doc = new jsPDF({
    unit: "mm",
    format: "a4",
  });

  const C = PDF_COLORS;

  const drawSidebarBg = () => {
    doc.setFillColor(...C.tint);
    doc.rect(0, 0, PDF.SIDE_W, PDF.H, "F");
  };

  drawSidebarBg();

  const side = {
    x: 12,
    w: PDF.SIDE_W - 24,
    y: PDF.TOP,
    page: 1,
  };

  const main = {
    x: PDF.SIDE_W + 10,
    w: PDF.W - PDF.SIDE_W - 24,
    y: PDF.TOP,
    page: 1,
  };

  /* Make sure the column has room, moving to a new page if needed */
  const room = (col, need) => {
    if (col.y + need > PDF.BOTTOM) {
      col.page += 1;

      while (doc.getNumberOfPages() < col.page) {
        doc.addPage();
        drawSidebarBg();
      }

      col.y = PDF.TOP;
    }

    doc.setPage(col.page);
  };

  const text = (
    col,
    str,
    {
      size = 9,
      bold = false,
      color = C.body,
      indent = 0,
      gap = 0,
      upper = false,
      lh = 1.4,
    } = {}
  ) => {
    const t = pdfClean(
      upper ? String(str ?? "").toUpperCase() : str
    ).trim();

    if (!t) return;

    const lineH = size * 0.3528 * lh;

    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);

    const lines = doc.splitTextToSize(t, col.w - indent);

    for (const line of lines) {
      room(col, lineH);

      doc.setFont("helvetica", bold ? "bold" : "normal");
      doc.setFontSize(size);
      doc.setTextColor(...color);

      doc.text(line, col.x + indent, col.y + lineH * 0.75);

      col.y += lineH;
    }

    col.y += gap;
  };

  const rule = (col, color, width) => {
    room(col, 3);

    doc.setDrawColor(...color);
    doc.setLineWidth(width);

    doc.line(col.x, col.y, col.x + col.w, col.y);

    col.y += 3.2;
  };

  const sideHeading = (label) => {
    text(side, label, {
      size: 8.5,
      bold: true,
      color: C.dark,
      upper: true,
      gap: 0.8,
    });

    rule(side, C.terracotta, 0.25);
  };

  const mainHeading = (label) => {
    text(main, label, {
      size: 10,
      bold: true,
      color: C.ink,
      upper: true,
      gap: 0.8,
    });

    rule(main, C.terracotta, 0.7);
  };

  const bullet = (col, str, opts = {}) => {
    const size = opts.size || 9;
    const lineH = size * 0.3528 * 1.4;

    room(col, lineH);

    doc.setFillColor(...C.terracotta);
    doc.circle(
      col.x + 1.1,
      col.y + lineH * 0.5,
      0.5,
      "F"
    );

    text(col, str, {
      size,
      indent: 4,
      gap: opts.gap ?? 1,
      color: opts.color || C.body,
    });
  };

  /* ---------- Sidebar ---------- */
  let hasPhotoImage = false;

  if (profile.photo) {
    const img = await loadCoverImage(
      profile.photo,
      PDF.SIDE_W / PDF.PHOTO_H
    );

    if (img) {
      doc.addImage(
        img,
        "JPEG",
        0,
        0,
        PDF.SIDE_W,
        PDF.PHOTO_H
      );

      side.y = PDF.PHOTO_H + 9;
      hasPhotoImage = true;
    }
  }

  if (!hasPhotoImage) {
    side.y = PDF.TOP + 2;
  }

  const contactLines = [
    getPhoneText(profile),
    profile.email,
    [profile.address, getLocationText(profile)]
      .filter(Boolean)
      .join(", "),
  ].filter(Boolean);

  if (contactLines.length) {
    sideHeading("Contact");

    contactLines.forEach((line) =>
      text(side, line, {
        size: 8.5,
        color: C.ink,
        gap: 1.6,
      })
    );

    side.y += 4;
  }

  const eduList = education.filter(
    (e) => e.institute || e.degree
  );

  if (eduList.length) {
    sideHeading("Education");

    eduList.forEach((edu) => {
      text(side, formatPeriod(edu), {
        size: 7.5,
        color: C.muted,
      });

      text(side, edu.institute, {
        size: 8.5,
        bold: true,
        color: C.ink,
      });

      text(side, edu.degree, {
        size: 8.5,
        gap: 3,
      });
    });

    side.y += 2;
  }

  if (skills.length) {
    sideHeading("Skills");

    skills.forEach((sk) =>
      bullet(side, sk.skill_name, {
        size: 8.5,
        color: C.ink,
        gap: 0.8,
      })
    );

    side.y += 4;
  }

  if (certifications.length) {
    sideHeading("Certifications");

    certifications.forEach((ev) =>
      bullet(side, ev.evidence_title, {
        size: 8.5,
        color: C.ink,
        gap: 1.2,
      })
    );
  }

  /* ---------- Main column ---------- */
  text(main, profile.full_name, {
    size: 26,
    bold: true,
    color: C.ink,
    upper: true,
    lh: 1.15,
    gap: 1,
  });

  text(main, profile.target_role, {
    size: 13,
    bold: true,
    color: C.terracotta,
    gap: 8,
  });

  if (profile.bio) {
    mainHeading("Professional Summary");

    text(main, profile.bio, {
      size: 9.5,
      lh: 1.5,
      gap: 8,
    });
  }

  const expList = experience.filter(
    (e) => e.title || e.company
  );

  if (expList.length || profile.is_fresher) {
    mainHeading("Work Experience");

    if (expList.length) {
      expList.forEach((exp) => {
        text(
          main,
          [formatPeriod(exp), exp.company]
            .filter(Boolean)
            .join("  |  "),
          {
            size: 8,
            color: C.muted,
          }
        );

        text(main, exp.title, {
          size: 10.5,
          bold: true,
          color: C.ink,
          gap: 1,
        });

        toBullets(exp.description).forEach((line) =>
          bullet(main, line, {
            size: 9,
            gap: 1,
          })
        );

        main.y += 4;
      });
    } else {
      text(main, "Fresher / early-career candidate.", {
        size: 9.5,
        gap: 4,
      });
    }

    main.y += 3;
  }

  if (projects.length) {
    mainHeading("Projects");

    projects.forEach((ev) => {
      text(main, ev.evidence_title, {
        size: 10.5,
        bold: true,
        color: C.ink,
      });

      text(main, ev.skillName ? `Skill: ${ev.skillName}` : "", {
        size: 8,
        color: C.terracotta,
      });

      text(main, ev.description, {
        size: 9,
        gap: 4,
      });
    });
  }

  return doc;
}

/* ====================================================================== */
/*  PAGE                                                                   */
/* ====================================================================== */

export default function JobSeekerProfilePage({
  user: propUser,
  role = "jobseeker",
  onNavigate: propOnNavigate,
  isEmployerView = false,
}) {
  const outlet = useOutletContext() || {};
  const routerNavigate = useNavigate();
  const [searchParams] = useSearchParams();

  const viewedSeekerId = searchParams.get("seekerId");
  const backSource = searchParams.get("from");

  // Admin public profile view is read-only
  const isAdminView = backSource === "admin";

  const user = propUser || outlet.user || {};

  const backLink =
    isEmployerView && backSource === "all-applications"
      ? {
          label: "Back to All Applications",
          path: "/employerdashboard/all-applications",
        }
      : isEmployerView && backSource === "search-candidates"
      ? {
          label: "Back to Search Candidates",
          path: "/employerdashboard/search-candidates",
        }
      : null;

  const handleNavigate = (tab) => {
    if (typeof propOnNavigate === "function") {
      propOnNavigate(tab);
      return;
    }

    if (typeof outlet.onNavigate === "function") {
      outlet.onNavigate(tab);
      return;
    }

    if (tab === "My Profile") {
      routerNavigate("/jobseekerdashboard/profile");
    } else if (tab === "My Skills") {
      routerNavigate("/jobseekerdashboard/skills");
    }
  };

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isDownloading, setIsDownloading] = useState(false);

  const [downloadError, setDownloadError] = useState("");

  useEffect(() => {
    let active = true;

    const fetchResumeProfile = async () => {
      setLoading(true);
      setError("");

      try {
        const token = getAuthToken();

        if (!token) {
          if (active) {
            setProfile(null);
            setError(
              "Please sign in again to view your profile."
            );
          }

          return;
        }

        const profileId = viewedSeekerId || "me";

        const response = await fetch(
          `${API_BASE_URL}/api/jobseeker/skills/public-profile/${encodeURIComponent(
            profileId
          )}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Failed to load your profile."
          );
        }

        if (active) {
          setProfile({
            ...EMPTY_PROFILE,
            ...(data.profile || {}),
          });
        }
      } catch (err) {
        console.error("Failed to fetch resume profile:", err);

        if (active) {
          setProfile(null);
          setError(
            err.message || "Failed to load your profile."
          );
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
  }, [viewedSeekerId]);

  const skills = profile?.skills || [];
  const experience = profile?.experience || [];
  const education = profile?.education || [];

  /* Every proof item, tagged with the skill it belongs to */
  const evidenceItems = useMemo(() => {
    const list = [];

    for (const sk of skills) {
      for (const ev of sk.evidence || []) {
        list.push({
          ...ev,
          skillName: sk.skill_name,
        });
      }
    }

    return list;
  }, [skills]);

  const certifications = useMemo(
    () =>
      evidenceItems.filter(
        (ev) => ev.evidence_type === "Certificate"
      ),
    [evidenceItems]
  );

  const projects = useMemo(
    () =>
      evidenceItems.filter(
        (ev) => ev.evidence_type !== "Certificate"
      ),
    [evidenceItems]
  );

  const handleOpenProof = (ev) => {
    openProof(ev);
  };

  const handleDownloadCv = async () => {
    if (!profile || isDownloading) return;

    const safeName = `${
      (profile.full_name || "Candidate")
        .trim()
        .replace(/[^a-zA-Z0-9]+/g, "_")
        .replace(/^_|_$/g, "") || "Candidate"
    }_CV.pdf`;

    setDownloadError("");
    setIsDownloading(true);

    try {
      const doc = await buildCvPdf(profile, {
        skills,
        experience,
        education,
        certifications,
        projects,
      });

      doc.save(safeName);
    } catch (err) {
      console.error("CV download failed:", err);

      setDownloadError(
        "Could not create your CV. Please try again."
      );
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div
      data-role={role}
      data-user={user?.name || ""}
      style={{
        fontFamily: '"Plus Jakarta Sans", Inter, sans-serif',
      }}
      className="mx-auto max-w-6xl space-y-5 font-sans text-stone-900"
    >
      {/* ACTION BAR */}
      <div className="flex flex-wrap items-center justify-end gap-2 rounded-2xl border border-stone-200/90 bg-white px-4 py-3 shadow-2xs">
        {backLink && (
          <button
            type="button"
            onClick={() => routerNavigate(backLink.path)}
            className="mr-auto inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 transition-colors hover:bg-[#faf8f5]"
          >
            <span aria-hidden="true">←</span>
            <span>{backLink.label}</span>
          </button>
        )}

        {downloadError && (
          <p
            className="mr-auto text-xs font-semibold text-rose-700"
            role="alert"
          >
            {downloadError}
          </p>
        )}

        {/* Hide Edit Profile for Employer and Admin views */}
        {!isEmployerView && !isAdminView && (
          <button
            type="button"
            onClick={() => handleNavigate("My Profile")}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 transition-colors hover:bg-[#faf8f5]"
          >
            <Pencil
              size={13}
              className="text-[#c84b31]"
            />

            <span>Edit Profile</span>
          </button>
        )}

        <button
          type="button"
          disabled={
            isDownloading ||
            loading ||
            Boolean(error)
          }
          onClick={handleDownloadCv}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#c84b31] px-4 py-2 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-[#b03b23] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Download size={13} />

          <span>
            {isDownloading
              ? "Preparing CV..."
              : "Download CV"}
          </span>
        </button>
      </div>

      {loading && (
        <div className="space-y-4">
          <div className="h-28 animate-pulse rounded-2xl border border-stone-200 bg-white" />

          <div className="h-72 animate-pulse rounded-2xl border border-stone-200 bg-white" />
        </div>
      )}

      {!loading && error && (
        <div className="rounded-2xl border border-rose-200 bg-white p-6 text-center">
          <p className="text-sm font-semibold text-rose-700">
            {error}
          </p>
        </div>
      )}

      {!loading && !error && profile && (
        <ProfileView
          profile={profile}
          skills={skills}
          experience={experience}
          education={education}
          certifications={certifications}
          projects={projects}
          onOpenProof={handleOpenProof}
          isReadOnly={isAdminView}
        />
      )}
    </div>
  );
}
