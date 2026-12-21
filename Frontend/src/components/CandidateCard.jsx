import { useState } from "react";
import {
  Briefcase,
  Check,
  GraduationCap,
  MapPin,
  Send,
  UserRound,
} from "lucide-react";

function CandidateAvatar({ image, name, className = "h-12 w-12" }) {
  const [failed, setFailed] = useState(false);

  if (image && !failed) {
    return (
      <img
        src={image}
        alt={name}
        onError={() => setFailed(true)}
        className={`${className} shrink-0 rounded-xl object-cover ring-2 ring-white`}
      />
    );
  }

  return (
    <div
      aria-label={`${name} (no photo)`}
      className={`${className} flex shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-2 ring-white`}
    >
      <UserRound size={25} />
    </div>
  );
}

export default function CandidateCard({
  candidate,
  requiredSkills = [],
  onOpen,
  onInvite,
}) {
  return (
    <article className="rounded-xl border border-stone-200 bg-stone-50/60 p-3 transition hover:border-brand-200">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-center lg:gap-5">
        <div className="flex min-w-0 items-start gap-3">
          <CandidateAvatar image={candidate.image} name={candidate.name} />
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => onOpen(candidate)}
              className="break-words text-left text-sm font-bold text-slate-900 hover:text-brand-600 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-200"
            >
              {candidate.name}
            </button>
            <p className="mt-1 flex items-start gap-1 text-xs leading-5 text-slate-500">
              <GraduationCap size={14} className="mt-0.5 shrink-0" />
              <span>Role: {candidate.role || candidate.targetRole || "Not specified"}</span>
            </p>
            {candidate.aiMatchScore ? (
              <p className="mt-1 text-[11px] font-bold text-brand-600">
                {candidate.aiMatchScore}% Match
              </p>
            ) : null}
          </div>
        </div>

        <div className="min-w-0 lg:border-l lg:border-stone-200 lg:pl-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Skills</p>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {(candidate.skills || []).slice(0, 5).map((skill) => {
              const isMatch = requiredSkills.some(
                (required) => required.toLowerCase() === skill.toLowerCase(),
              );
              return (
                <span
                  key={skill}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-bold ${
                    isMatch
                      ? "border-brand-200 bg-brand-50 text-brand-700"
                      : "border-stone-200 bg-white text-slate-600"
                  }`}
                >
                  {isMatch && <Check size={10} />}
                  {skill}
                </span>
              );
            })}
            {(!candidate.skills || candidate.skills.length === 0) && (
              <span className="text-xs text-slate-500">Not specified</span>
            )}
          </div>
        </div>

        <div className="min-w-0 lg:border-l lg:border-stone-200 lg:pl-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Experience</p>
          <p className="mt-1 flex items-center gap-1 text-sm font-bold text-slate-800">
            <Briefcase size={14} className="text-slate-400" />
            {candidate.exp || "Not specified"}
          </p>
          <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
            <MapPin size={13} className="text-brand-500" />
            {candidate.location || "Location not specified"}
          </p>
        </div>

        <div className="flex flex-col items-stretch gap-2 lg:items-end">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onInvite(candidate);
            }}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-brand-500 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-brand-600"
          >
            <Send size={13} />
            Invite
          </button>
          <span className="text-center text-[10px] font-medium text-slate-500 lg:text-right">
            {candidate.status && candidate.status !== "none" ? "Invite sent" : "Not invited"}
          </span>
        </div>
      </div>
    </article>
  );
}
