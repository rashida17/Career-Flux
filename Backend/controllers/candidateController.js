import JobSeekerProfile from "../models/JobSeekerProfile.js";
import JobSeekerSkill from "../models/JobSeekerSkill.js";
import Invitation from "../models/Invitation.js";

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const rx = (s) => new RegExp(escapeRegex(s), "i");
const exactRx = (s) => new RegExp(`^${escapeRegex(s)}$`, "i");

// Same groups as the frontend EXP_OPTIONS
const EXP_RANGES = {
  "Fresh Graduate": { $lt: 1 },
  "1-2 years": { $gte: 1, $lt: 3 },
  "3-5 years": { $gte: 3, $lt: 5 },
  "5+ years": { $gte: 5 },
};

const expGroupOf = (y = 0) =>
  y < 1 ? "Fresh Graduate" : y < 3 ? "1-2 years" : y < 5 ? "3-5 years" : "5+ years";

// Adds `experienceYears` to each profile, calculated from the experience[] entries
// (startYear / endYear are strings in the teammate's model).
function experienceYearsStage() {
  const year = new Date().getFullYear();
  const toInt = (field) => ({
    $convert: { input: field, to: "int", onError: 0, onNull: 0 },
  });

  return {
    $addFields: {
      experienceYears: {
        $cond: [
          "$is_fresher",
          0,
          {
            $reduce: {
              input: { $ifNull: ["$experience", []] },
              initialValue: 0,
              in: {
                $let: {
                  vars: {
                    s: toInt("$$this.startYear"),
                    e: { $cond: ["$$this.current", year, toInt("$$this.endYear")] },
                  },
                  in: {
                    $add: [
                      "$$value",
                      {
                        $cond: [
                          { $and: [{ $gt: ["$$s", 0] }, { $gt: ["$$e", 0] }] },
                          { $max: [0, { $subtract: ["$$e", "$$s"] }] },
                          0,
                        ],
                      },
                    ],
                  },
                },
              },
            },
          },
        ],
      },
    },
  };
}

// userIds of seekers who have ALL the given skills (case-insensitive, exact name)
async function userIdsWithAllSkills(list) {
  const wanted = [...new Set(list.map((s) => s.toLowerCase()))];
  const rows = await JobSeekerSkill.aggregate([
    { $match: { $or: wanted.map((s) => ({ skill_name: exactRx(s) })) } },
    { $group: { _id: "$userId", names: { $addToSet: { $toLower: "$skill_name" } } } },
    { $match: { $expr: { $gte: [{ $size: "$names" }, wanted.length] } } },
  ]);
  return rows.map((r) => r._id);
}

export const searchCandidates = async (req, res) => {
  try {
    const { q, role, exp, location, skills } = req.query;
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit) || 12, 50);

    // Only profiles that were actually saved (education is required on save)
    const and = [{ "education.0": { $exists: true } }];

    // Keyword: name, target role, job titles or a skill name
    if (q?.trim()) {
      const r = rx(q.trim());
      const skillUserIds = await JobSeekerSkill.distinct("userId", { skill_name: r });
      and.push({
        $or: [
          { full_name: r },
          { target_role: r },
          { target_job_title: r },
          { "experience.title": r },
          { userId: { $in: skillUserIds } },
        ],
      });
    }

    // "Frontend Developer (TypeScript)" -> matches "Frontend Developer"
    if (role) {
      const rolePattern = rx(role.replace(/\(.*?\)/g, "").trim());
      and.push({
        $or: [{ target_role: rolePattern }, { target_job_title: rolePattern }],
      });
    }

    // Match new city/country fields while retaining legacy location matching.
    if (location) {
      const locationParts = location.split(",").map((part) => part.trim());
      const cityPattern = rx(locationParts[0]);
      if (locationParts[1]) {
        const countryPattern = rx(locationParts[1]);
        and.push({
          $and: [
            { $or: [{ city: cityPattern }, { location: cityPattern }] },
            {
              $or: [
                { country: countryPattern },
                { country: { $exists: false } },
              ],
            },
          ],
        });
      } else {
        and.push({
          $or: [
            { city: cityPattern },
            { location: cityPattern },
            { country: cityPattern },
          ],
        });
      }
    }

    // Required skills: candidate must have all of them
    if (skills) {
      const list = skills.split(",").map((s) => s.trim()).filter(Boolean);
      if (list.length) {
        const ids = await userIdsWithAllSkills(list);
        and.push({ userId: { $in: ids } });
      }
    }

    const pipeline = [
      { $match: { $and: and } },
      experienceYearsStage(),
      ...(exp && EXP_RANGES[exp] ? [{ $match: { experienceYears: EXP_RANGES[exp] } }] : []),
      { $sort: { updatedAt: -1 } },
      {
        $facet: {
          data: [{ $skip: (page - 1) * limit }, { $limit: limit }],
          count: [{ $count: "n" }],
        },
      },
    ];

    const [result] = await JobSeekerProfile.aggregate(pipeline);
    const profiles = result.data;
    const total = result.count[0]?.n || 0;

    // Skill names for the cards on this page
    const skillDocs = await JobSeekerSkill.find({
      userId: { $in: profiles.map((p) => p.userId) },
    })
      .select("userId skill_name")
      .lean();
    const skillMap = new Map();
    skillDocs.forEach((s) => {
      const key = String(s.userId);
      if (!skillMap.has(key)) skillMap.set(key, []);
      skillMap.get(key).push(s.skill_name);
    });

    // Invitation status for THIS employer
    const invites = await Invitation.find({
      employer: req.user._id,
      candidate: { $in: profiles.map((p) => p._id) },
    })
      .sort({ createdAt: 1 }) // newest last, so it wins in the Map
      .select("candidate status job")
      .lean();
    const invitationMap = new Map();
    invites.forEach((invite) => {
      const candidateId = String(invite.candidate);
      const current = invitationMap.get(candidateId) || [];
      current.push({
        jobId: String(invite.job),
        status: invite.status,
      });
      invitationMap.set(candidateId, current);
    });

    // Shape expected by CandidateCard.jsx
    const candidates = profiles.map((p) => ({
      id: p._id,
      userId: p.userId,
      name: p.full_name,
      image: p.photo,
      role:
        p.experience?.[p.experience.length - 1]?.title ||
        p.target_role ||
        p.target_job_title,
      targetRole: p.target_role || p.target_job_title,
      exp: p.is_fresher ? "Fresher" : `${p.experienceYears} yrs exp`,
      expGroup: expGroupOf(p.experienceYears),
      location: p.city || p.location,
      city: p.city || p.location || "",
      country: p.country || "Pakistan",
      skills: skillMap.get(String(p.userId)) || [],
      email: p.email,
      status: invitationMap.get(String(p._id))?.find((i) => i.status === "pending")?.status
        ?? invitationMap.get(String(p._id))?.[0]?.status
        ?? "none",
      invitations: invitationMap.get(String(p._id)) ?? [],
      invitedJobIds: (invitationMap.get(String(p._id)) ?? []).map((i) => i.jobId),
    }));

    res.json({ candidates, total, page, pages: Math.max(Math.ceil(total / limit), 1) });
  } catch (err) {
    console.error("searchCandidates error:", err);
    res.status(500).json({ message: "Failed to search candidates" });
  }
};