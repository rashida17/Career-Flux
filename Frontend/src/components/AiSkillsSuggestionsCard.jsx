
import { useState } from "react";
import {
  Sparkles,
  Compass,
  Lock,
  ArrowRight,
  Zap,
  CheckCircle2,
  Target,
  BookOpen,
  GraduationCap,
  Plus,
  Check,
} from "lucide-react";

const BRAND = "#C84B31";

// Reusable AI badge
function AiBadge() {
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#C84B31]/15 bg-[#FDF3F0] px-2.5 py-1 text-[10px] font-semibold text-[#C84B31]">
      <Zap size={11} className="fill-current" />
      AI Powered
    </span>
  );
}

// Reusable card heading
function CardHeader({ icon: Icon, title, description, badge = true }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FDF3F0] text-[#C84B31]">
          <Icon size={19} strokeWidth={2} />
        </div>

        <div className="min-w-0">
          <h3 className="text-sm font-bold tracking-tight text-stone-900">
            {title}
          </h3>
          <p className="mt-0.5 text-[11px] leading-4 text-stone-500">
            {description}
          </p>
        </div>
      </div>

      {badge && <AiBadge />}
    </div>
  );
}

// 1. AI Skill Suggestions Card
export function AiSkillSuggestionsCard({
  user,
  onNavigate,
  onAddSkill,
}) {
  const hasSkills = user?.skills?.length > 0;
  const profileProgress = user?.profileCompletionProgress || 0;

  const existingSkills = (user?.skills || []).map((skill) =>
    String(skill).toLowerCase()
  );

  const suggestions = (user?.skillSuggestions || [])
    .filter(
      (skill) =>
        skill?.name &&
        !existingSkills.includes(String(skill.name).toLowerCase())
    )
    .slice(0, 3);

  const [addedSkills, setAddedSkills] = useState([]);

  const handleAddSkill = (skill) => {
    setAddedSkills((previous) =>
      previous.includes(skill) ? previous : [...previous, skill]
    );

    onAddSkill?.(skill);
  };

  return (
    <section className="flex h-full min-h-[330px] flex-col rounded-2xl border border-stone-200/80 bg-white p-5 transition-shadow duration-200 hover:shadow-md sm:p-6">
      <CardHeader
        icon={Sparkles}
        title="AI Skill Suggestions"
        description="Discover skills to strengthen your profile"
      />

      {hasSkills ? (
        <div className="mt-6 flex flex-1 flex-col">
          {/* Current Skills */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h4 className="text-xs font-semibold text-stone-700">
                Your current skills
              </h4>

              <button
                type="button"
                onClick={() => onNavigate?.("My Skills")}
                className="text-[11px] font-semibold text-[#C84B31] transition hover:underline"
              >
                View all
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {user.skills.slice(0, 6).map((skill, idx) => (
                <button
                  key={`${skill}-${idx}`}
                  type="button"
                  onClick={() => onNavigate?.("My Skills")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-100 bg-emerald-50/60 px-2.5 py-1.5 text-xs font-medium text-emerald-800 transition hover:border-emerald-200 hover:bg-emerald-50"
                >
                  <CheckCircle2
                    size={13}
                    className="shrink-0 text-emerald-600"
                  />
                  {skill}
                </button>
              ))}
            </div>

            {user.skills.length > 6 && (
              <p className="mt-2 text-[10px] text-stone-400">
                +{user.skills.length - 6} more skills
              </p>
            )}
          </div>

          {/* Recommended Skills */}
          <div className="mt-6 border-t border-stone-100 pt-5">
            <div className="mb-3">
              <h4 className="text-xs font-semibold text-stone-800">
                Recommended for you
              </h4>
              <p className="mt-1 text-[11px] text-stone-400">
                Based on your career profile and job trends
              </p>
            </div>

            {suggestions.length > 0 ? (
              <div className="space-y-2.5">
                {suggestions.map((skill, idx) => {
                  const isAdded = addedSkills.includes(skill.name);

                  return (
                    <div
                      key={`${skill.name}-${idx}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-stone-100 bg-stone-50/60 px-3.5 py-3 transition-colors hover:border-stone-200"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-stone-800">
                          {skill.name}
                        </p>

                        {skill.reason && (
                          <p className="mt-1 text-[11px] leading-4 text-stone-500">
                            {skill.reason}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={isAdded}
                        onClick={() => handleAddSkill(skill.name)}
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-[11px] font-semibold transition ${
                          isAdded
                            ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border border-[#C84B31]/20 bg-white text-[#C84B31] hover:border-[#C84B31] hover:bg-[#C84B31] hover:text-white"
                        }`}
                      >
                        {isAdded ? (
                          <>
                            <Check size={12} />
                            Added
                          </>
                        ) : (
                          <>
                            <Plus size={12} />
                            Add
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-stone-200 bg-stone-50/70 px-4 py-5 text-center">
                <p className="text-xs font-medium text-stone-600">
                  You're all caught up!
                </p>
                <p className="mt-1 text-[11px] text-stone-400">
                  No new skill suggestions available right now.
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigate?.("My Skills")}
            className="mt-auto inline-flex items-center gap-2 pt-5 text-xs font-semibold text-[#C84B31] transition-all hover:gap-3"
          >
            Explore My Skills
            <ArrowRight size={14} />
          </button>
        </div>
      ) : (
        <div className="mt-6 flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-stone-200 bg-stone-50/60 px-5 py-8 text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FDF3F0] text-[#C84B31]">
            <Lock size={20} />
          </div>

          <h4 className="text-sm font-bold text-stone-800">
            Unlock AI Skill Analysis
          </h4>

          <p className="mt-2 max-w-xs text-xs leading-5 text-stone-500">
            Add your skills and target job role to receive personalized
            recommendations for your career growth.
          </p>

          <button
            type="button"
            onClick={() => onNavigate?.("My Profile")}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#C84B31] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#AD3E28]"
          >
            Complete Profile
            <ArrowRight size={14} />
          </button>

          <p className="mt-2 text-[10px] text-stone-400">
            Profile completion: {profileProgress}%
          </p>
        </div>
      )}
    </section>
  );
}

// 2. Learning Roadmap Card
export function LearningRoadmapCard({ user, onNavigate }) {
  const roadmap = user?.roadmap;
  const hasRoadmap = Boolean(roadmap);

  const targetJob =
    roadmap?.targetJobTitle ||
    user?.targetJobTitle ||
    "Your Target Role";

  const ready = roadmap?.learned || 0;
  const total = roadmap?.total || 0;
  const progress =
    total > 0 ? Math.min((ready / total) * 100, 100) : 0;

  const missingSkills = (roadmap?.missingSkills || []).slice(0, 3);

  return (
    <section className="flex h-full min-h-[330px] flex-col rounded-2xl border border-stone-200/80 bg-white p-5 transition-shadow duration-200 hover:shadow-md sm:p-6">
      <CardHeader
        icon={Compass}
        title="Learning Roadmap"
        description="Your personalized career learning path"
      />

      {hasRoadmap ? (
        <div className="mt-6 flex flex-1 flex-col">
          {/* Target Role */}
          <div className="rounded-xl border border-stone-100 bg-stone-50/70 p-3.5">
            <div className="flex items-center gap-2">
              <Target size={15} className="text-[#C84B31]" />
              <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                Your target role
              </p>
            </div>

            <p className="mt-2 text-sm font-bold text-stone-900">
              {targetJob}
            </p>
          </div>

          {/* Learning Progress */}
          <div className="mt-6">
            <div className="mb-2.5 flex items-center justify-between gap-3">
              <h4 className="text-xs font-semibold text-stone-700">
                Learning progress
              </h4>

              <span className="text-[11px] font-semibold tabular-nums text-stone-600">
                {ready}/{total} skills
              </span>
            </div>

            <div className="h-2 overflow-hidden rounded-full bg-stone-100">
              <div
                className="h-full rounded-full bg-[#C84B31] transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>

            <p className="mt-2 text-[10px] text-stone-400">
              {Math.round(progress)}% of your learning goals completed
            </p>
          </div>

          {/* Missing Skills */}
          <div className="mt-6">
            <h4 className="mb-3 text-xs font-semibold text-stone-800">
              Skills to learn next
            </h4>

            {missingSkills.length > 0 ? (
              <div className="space-y-3">
                {missingSkills.map((skill, idx) => (
                  <div
                    key={`${skill.name}-${idx}`}
                    className="flex items-center justify-between gap-3"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FDF3F0] text-[#C84B31]">
                        <BookOpen size={14} />
                      </div>

                      <p className="truncate text-xs font-medium text-stone-700">
                        {skill.name}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onNavigate?.("Career Roadmap")}
                      className="shrink-0 text-[10px] font-semibold text-[#C84B31] transition hover:underline"
                    >
                      Learn
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl bg-emerald-50/60 px-4 py-4 text-center">
                <CheckCircle2
                  size={19}
                  className="mx-auto mb-2 text-emerald-600"
                />
                <p className="text-xs font-semibold text-emerald-800">
                  Great progress!
                </p>
                <p className="mt-1 text-[11px] text-emerald-700/80">
                  No missing skills to show right now.
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigate?.("Career Roadmap")}
            className="mt-auto flex w-full items-center justify-center gap-2 rounded-xl border border-[#C84B31]/25 py-2.5 text-xs font-semibold text-[#C84B31] transition hover:border-[#C84B31] hover:bg-[#FDF3F0]"
          >
            View Full Roadmap
            <ArrowRight size={14} />
          </button>
        </div>
      ) : (
        <div className="mt-6 flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-stone-200 bg-stone-50/60 px-5 py-8 text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FDF3F0] text-[#C84B31]">
            <GraduationCap size={21} />
          </div>

          <h4 className="text-sm font-bold text-stone-800">
            Your Roadmap Is Not Ready Yet
          </h4>

          <p className="mt-2 max-w-xs text-xs leading-5 text-stone-500">
            Add your target role and complete your profile to generate a
            personalized learning roadmap.
          </p>

          <button
            type="button"
            onClick={() => onNavigate?.("My Profile")}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#C84B31] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#AD3E28]"
          >
            Set Up Your Profile
            <ArrowRight size={14} />
          </button>
        </div>
      )}
    </section>
  );
}
