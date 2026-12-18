/* ---------- Matching engine ---------- */
const ALIAS = { reactjs: "react", "react.js": "react", js: "javascript", ts: "typescript", node: "node.js", nodejs: "node.js", postgres: "postgresql", tailwind: "tailwind css" };
const canon = (s) => { const k = s.trim().toLowerCase(); return ALIAS[k] || k; };

const STOP = new Set(["developer", "engineer", "intern", "junior", "senior", "and", "the", "of", "a"]);
const FAMILIES = {
  frontend: ["frontend", "react", "ui", "web", "angular", "vue"],
  backend: ["backend", "node", "api", "django"],
  fullstack: ["fullstack", "mern", "full"],
  data: ["data", "analyst", "ml", "analytics"],
  design: ["design", "designer", "ux"],
  qa: ["qa", "tester", "testing", "quality"],
};
const tokens = (text) =>
  text.toLowerCase()
    .replace(/front[\s-]?end/g, "frontend").replace(/back[\s-]?end/g, "backend").replace(/full[\s-]?stack/g, "fullstack")
    .split(/[^a-z0-9]+/).filter((t) => t && !STOP.has(t));
const familiesOf = (toks) =>
  Object.keys(FAMILIES).filter((f) => toks.some((t) => FAMILIES[f].includes(t)));

export const labelFor = (score) => (score >= 70 ? "Strong" : score >= 40 ? "Medium" : "Weak");

export const daysLeft = (job) => Math.ceil((new Date(job.deadline) - Date.now()) / 86400000);

export const hasProfileData = (p) => p.skills.length > 0 || Boolean(p.targetRole?.trim());

/* Score 0-100. Weights: skills 55, role 25, experience 10, location 10.
   Signals the profile cannot provide are left out and the rest are re-weighted.
   Verified skills count fully, unverified owned skills 0.85. */
export function scoreJob(job, profile) {
  const have = new Map(profile.skills.map((s) => [canon(s.name), s.verified]));
  const req = job.requiredSkills || [];
  const matched = req.filter((s) => have.has(canon(s)));
  const missing = req.filter((s) => !have.has(canon(s)));
  const verifiedMatched = matched.filter((s) => have.get(canon(s)));

  const skillV = req.length
    ? (verifiedMatched.length + (matched.length - verifiedMatched.length) * 0.85) / req.length : 0;

  const roleToks = tokens(profile.targetRole || "");
  const titleToks = tokens(job.title);
  const direct = roleToks.length ? roleToks.filter((t) => titleToks.includes(t)).length / roleToks.length : 0;
  const family = familiesOf(roleToks).some((f) => familiesOf(titleToks).includes(f)) ? 0.8 : 0;
  const roleV = Math.max(direct, family);

  const expV = profile.yearsExperience >= job.experienceMin ? 1
    : job.experienceMin - profile.yearsExperience <= 1 ? 0.5 : 0;
  const locV = !profile.city ? 0
    : job.mode === "Remote" || job.location.toLowerCase().includes(profile.city.toLowerCase()) ? 1 : 0;

  const parts = [
    { w: 55, v: skillV, on: profile.skills.length > 0 && req.length > 0 },
    { w: 25, v: roleV, on: roleToks.length > 0 },
    { w: 10, v: expV, on: true },
    { w: 10, v: locV, on: Boolean(profile.city) },
  ].filter((p) => p.on);
  const totalW = parts.reduce((n, p) => n + p.w, 0) || 1;
  const score = Math.round((parts.reduce((n, p) => n + p.w * p.v, 0) / totalW) * 100);

  const roleFit = roleV >= 0.8;
  const reason =
    `${matched.length} of ${req.length} required skills` +
    (roleFit ? " · fits your target role" : "") +
    (locV ? "" : job.mode === "Remote" ? "" : " · different city");

  return {
    score, label: labelFor(score), matched, missing,
    verifiedMatched, roleFit, reason,
  };
}
