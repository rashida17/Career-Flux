import JobSeekerSkill from "../models/JobSeekerSkill.js";

export const getSkills = async (req, res) => {
  try {
    const skills = await JobSeekerSkill.find({ userId: req.user._id }).sort({
      createdAt: -1,
    });
    res.status(200).json({ skills });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const addSkill = async (req, res) => {
  try {
    const { skill_name, proficiency_level, is_ai_suggested } = req.body;
    const skill = await JobSeekerSkill.create({
      userId: req.user._id,
      skill_name,
      proficiency_level: proficiency_level || "Beginner",
      is_ai_suggested: Boolean(is_ai_suggested),
    });
    res.status(201).json({ skill });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const addEvidence = async (req, res) => {
  try {
    const { evidence_title, evidence_type, description, proof_link, file_name } =
      req.body;
    const skill = await JobSeekerSkill.findOne({
      _id: req.params.skillId,
      userId: req.user._id,
    });
    if (!skill) return res.status(404).json({ message: "Skill not found" });

    skill.evidence.push({
      evidence_title,
      evidence_type,
      description: description || "",
      proof_link,
      file_name: file_name || null,
    });
    await skill.save();
    res.status(201).json({ skill });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const deleteSkill = async (req, res) => {
  try {
    const deleted = await JobSeekerSkill.findOneAndDelete({
      _id: req.params.skillId,
      userId: req.user._id,
    });
    if (!deleted) return res.status(404).json({ message: "Skill not found" });
    res.status(200).json({ message: "Skill deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const deleteEvidence = async (req, res) => {
  try {
    const skill = await JobSeekerSkill.findOne({
      _id: req.params.skillId,
      userId: req.user._id,
    });
    if (!skill) return res.status(404).json({ message: "Skill not found" });

    skill.evidence = skill.evidence.filter(
      (ev) => String(ev._id) !== req.params.evidenceId
    );
    await skill.save();
    res.status(200).json({ skill });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};