import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Compass,
  Plus,
  Sparkles,
  Target,
} from "lucide-react";

const SUGGESTED_ROLES = [
  "Frontend Developer",
  "Full Stack Developer",
  "Backend Developer",
  "UI/UX Designer",
];

const ROLE_CATALOG = [
  {
    keys: [
      "frontend",
      "front end",
      "front-end",
      "react developer",
      "web developer",
    ],
    title: "Frontend Developer",
    skills: [
      { name: "HTML", reason: "Foundation of every web interface" },
      { name: "CSS", reason: "Layout and responsive design" },
      { name: "JavaScript", reason: "Core language of frontend work" },
      { name: "React", reason: "Most requested frontend library" },
      { name: "Tailwind CSS", reason: "Popular utility-first styling" },
      { name: "TypeScript", reason: "Widely required in frontend listings" },
      { name: "Next.js", reason: "Popular React framework" },
      { name: "Testing (Jest)", reason: "Expected by quality-focused teams" },
      { name: "Git", reason: "Core tool for collaboration" },
    ],
  },
  {
    keys: ["backend", "back end", "back-end", "node", "api developer"],
    title: "Backend Developer",
    skills: [
      { name: "Node.js", reason: "Common runtime for backend services" },
      { name: "Express", reason: "Standard framework for Node APIs" },
      { name: "SQL", reason: "Relational database querying" },
      { name: "PostgreSQL", reason: "Widely used production database" },
      { name: "REST APIs", reason: "Core of backend development" },
      { name: "Authentication (JWT)", reason: "Required for secure apps" },
      { name: "Git", reason: "Core tool for collaboration" },
    ],
  },
  {
    keys: ["full stack", "fullstack", "full-stack"],
    title: "Full Stack Developer",
    skills: [
      { name: "HTML", reason: "Foundation of every web interface" },
      { name: "JavaScript", reason: "Used on frontend and backend" },
      { name: "React", reason: "Most requested frontend library" },
      { name: "Node.js", reason: "Common backend runtime" },
      { name: "SQL", reason: "Relational databases" },
      { name: "REST APIs", reason: "Connects frontend and backend" },
      { name: "Git", reason: "Core tool for collaboration" },
    ],
  },
  {
    keys: ["data analyst", "data analysis", "analyst"],
    title: "Data Analyst",
    skills: [
      { name: "SQL", reason: "Primary tool for querying data" },
      { name: "Excel", reason: "Common for quick analysis" },
      { name: "Python", reason: "Data cleaning and analysis" },
      { name: "Power BI", reason: "Popular dashboard tool" },
      { name: "Statistics", reason: "Interpreting data correctly" },
    ],
  },
  {
    keys: ["ui", "ux", "designer", "design"],
    title: "UI/UX Designer",
    skills: [
      { name: "Figma", reason: "Industry-standard design tool" },
      { name: "Wireframing", reason: "Plans layouts before design" },
      { name: "Prototyping", reason: "Tests ideas before development" },
      { name: "User Research", reason: "Grounds design in real needs" },
      { name: "Design Systems", reason: "Keeps interfaces consistent" },
    ],
  },
];

const mockAiMatch = (role) => {
  const q = role.trim().toLowerCase();
  const found = ROLE_CATALOG.find((r) => r.keys.some((k) => q.includes(k)));
  return new Promise((resolve) =>
    setTimeout(
      () =>
        resolve(
          found
            ? { roleTitle: found.title, requiredSkills: found.skills }
            : { roleTitle: null, requiredSkills: [] }
        ),
      650
    )
  );
};

export default function CareerMatchPanel({
  skills,
  initialTargetRole = "",
  onTargetRoleChange,
  onGenerateRoadmap,
  onNavigate,
  onNotify,
  onAddSuggestedSkill,
  formatSkillTitle,
  SearchInputBarComponent,
  IconButtonComponent,
}) {
  const [roleInput, setRoleInput] = useState(initialTargetRole);
  const [roleError, setRoleError] = useState("");
  const [aiStatus, setAiStatus] = useState("idle");
  const [aiResult, setAiResult] = useState({
    roleTitle: null,
    requiredSkills: [],
  });
  const searchId = useRef(0);
  const onRoleChangeRef = useRef(onTargetRoleChange);
  onRoleChangeRef.current = onTargetRoleChange;

  const runSearch = useCallback(async (role) => {
    const value = (role || "").trim();
    if (value.length < 3) {
      return setRoleError("Enter a job role (at least 3 characters).");
    }
    setRoleInput(value);
    setRoleError("");
    setAiStatus("loading");
    const myId = ++searchId.current;
    try {
      const res = await mockAiMatch(value);
      if (myId !== searchId.current) return;
      setAiResult(res);
      setAiStatus(res.roleTitle ? "done" : "unknown");
      if (res.roleTitle) onRoleChangeRef.current?.(res.roleTitle);
    } catch {
      if (myId === searchId.current) setAiStatus("error");
    }
  }, []);

  useEffect(() => {
    if (initialTargetRole) runSearch(initialTargetRole);
  }, [initialTargetRole, runSearch]);

  const clearRoleSearch = () => {
    searchId.current++;
    setRoleInput("");
    setRoleError("");
    setAiStatus("idle");
    setAiResult({ roleTitle: null, requiredSkills: [] });
  };

  const haveSet = useMemo(
    () => new Set(skills.map((s) => s.skill_name.toLowerCase())),
    [skills]
  );

  const matched = useMemo(
    () =>
      aiResult.requiredSkills.filter((r) =>
        haveSet.has(r.name.toLowerCase())
      ),
    [aiResult, haveSet]
  );

  const missing = useMemo(
    () =>
      aiResult.requiredSkills.filter(
        (r) => !haveSet.has(r.name.toLowerCase())
      ),
    [aiResult, haveSet]
  );

  const requiredTotal = aiResult.requiredSkills.length;
  const matchPct = requiredTotal
    ? Math.round((matched.length / requiredTotal) * 100)
    : 0;

  const getRoadmap = (name) => {
    if (onGenerateRoadmap) onGenerateRoadmap(name, aiResult.roleTitle);
    else if (onNavigate) onNavigate("Career Roadmap", { focusSkills: [name] });
    else onNotify(`Roadmap for ${name} is coming soon.`);
  };

  return (
    <aside className="lg:sticky lg:top-6 lg:col-span-5">
      <section className="flex flex-col rounded-3xl border border-stone-200/80 bg-white p-6 shadow-xs sm:p-7">
        <div className="flex items-center gap-3.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#c84b31]/15 bg-[#fdf4f2] text-[#c84b31]">
            <Sparkles size={19} />
          </span>
          <div className="min-w-0">
            <h2 className="text-lg font-extrabold tracking-tight text-slate-900">
              AI Career Match
            </h2>
            <p className="text-xs font-medium text-stone-500">
              {aiStatus === "done"
                ? `Role benchmark: ${aiResult.roleTitle}`
                : "Compare your skills against target roles"}
            </p>
          </div>
        </div>

        <div className="mt-5">
          <SearchInputBarComponent
            value={roleInput}
            onChange={(val) => {
              setRoleInput(val);
              setRoleError("");
            }}
            onClear={clearRoleSearch}
            onSubmit={() => runSearch(roleInput)}
            placeholder="e.g., Full Stack Developer..."
            ariaLabel="Target job role"
            submitLabel="Search role match"
            loading={aiStatus === "loading"}
            error={roleError}
          />
        </div>

        <div className="mt-5">
          {aiStatus === "idle" && (
            <div className="flex min-h-[240px] flex-col items-center justify-center rounded-2xl bg-[#faf8f5] px-5 py-8 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#c84b31]/15 bg-[#fdf4f2] text-[#c84b31]">
                <Target size={20} />
              </span>
              <p className="mt-3 text-sm font-bold text-slate-900">
                No role selected yet
              </p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-stone-500">
                Search a target role or pick a suggestion below to see matched
                skills and gaps.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                {SUGGESTED_ROLES.map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => runSearch(role)}
                    className="rounded-full border border-stone-200/90 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-[#c84b31]/40 hover:bg-[#fdf4f2] hover:text-[#c84b31]"
                  >
                    {role}
                  </button>
                ))}
              </div>
            </div>
          )}

          {aiStatus === "loading" && (
            <div className="space-y-2.5">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-12 animate-pulse rounded-xl bg-[#faf8f5]"
                />
              ))}
            </div>
          )}

          {aiStatus === "unknown" && (
            <div className="rounded-2xl bg-[#faf8f5] px-5 py-8 text-center">
              <p className="text-sm font-bold text-slate-900">
                No preset breakdown for &ldquo;{roleInput}&rdquo;
              </p>
              <p className="mt-1 text-xs text-stone-500">
                Try one of these popular roles:
              </p>
              <div className="mt-3.5 flex flex-wrap justify-center gap-1.5">
                {SUGGESTED_ROLES.map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => runSearch(role)}
                    className="rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-[#c84b31]/40 hover:bg-[#fdf4f2] hover:text-[#c84b31]"
                  >
                    {role}
                  </button>
                ))}
              </div>
            </div>
          )}

          {aiStatus === "done" && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-[#faf8f5] p-4">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                    Role Readiness
                  </p>
                  <p className="text-xs font-extrabold text-slate-900">
                    {matched.length} / {requiredTotal} skills ({matchPct}%)
                  </p>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-stone-200/80">
                  <div
                    className="h-full rounded-full bg-[#c84b31] transition-all duration-500"
                    style={{ width: `${matchPct}%` }}
                  />
                </div>
              </div>

              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                  Matched ({matched.length})
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {matched.length > 0 ? (
                    matched.map((m) => (
                      <span
                        key={m.name}
                        className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50/90 px-2.5 py-1 text-xs font-semibold text-emerald-700"
                      >
                        <CheckCircle2 size={12} aria-hidden="true" />
                        {formatSkillTitle(m.name)}
                      </span>
                    ))
                  ) : (
                    <p className="text-xs text-stone-500">
                      None of the core skills for this role are in your list
                      yet.
                    </p>
                  )}
                </div>
              </div>

              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                  Skill Gaps ({missing.length})
                </p>
                {missing.length === 0 ? (
                  <p className="mt-2 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-700">
                    You have all core skills for {aiResult.roleTitle}!
                  </p>
                ) : (
                  <ul className="mt-2 space-y-2">
                    {missing.map((s) => (
                      <li
                        key={s.name}
                        className="flex items-center justify-between gap-3 rounded-xl border border-stone-200/75 bg-[#faf8f5]/75 px-3.5 py-2.5 transition-colors hover:border-[#c84b31]/30 hover:bg-white"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-slate-900">
                            {formatSkillTitle(s.name)}
                          </p>
                          <p className="truncate text-xs text-stone-500">
                            {s.reason}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => getRoadmap(s.name)}
                            className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#c84b31]/20 bg-white px-2.5 text-[11px] font-bold text-[#c84b31] transition-colors hover:bg-[#fdf4f2]"
                          >
                            <Compass size={12} />
                            <span>Roadmap</span>
                          </button>
                          <IconButtonComponent
                            label={`Add ${s.name}`}
                            onClick={() => onAddSuggestedSkill(s.name)}
                            className="bg-white ring-1 ring-inset ring-stone-200/80"
                          >
                            <Plus size={14} />
                          </IconButtonComponent>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </aside>
  );
}
