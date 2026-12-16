import { useState, useEffect } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import {
  User,
  Mail,
  Phone,
  MapPin,
  Plus,
  Trash2,
  GraduationCap,
  Building2,
  ChevronDown,
  ArrowUpRight,
} from "lucide-react";

import ConfigForm from "../components/FormLayout";
import ProfilePhotoUpload from "../components/jobseeker/profile/ProfilePhotoUpload";
import {
  fetchJobSeekerProfile,
  getJobSeekerProfileToken,
  saveJobSeekerProfile,
} from "../api/jobSeekerProfile";

/* ---------- Shared input styles ---------- */

const inputBase =
  "w-full rounded-2xl border bg-stone-50/90 px-4 py-3.5 text-sm font-medium text-slate-800 " +
  "placeholder:text-stone-400 outline-none transition-all focus:bg-white focus:ring-4 focus:ring-brand-500/10";

const inputOk =
  "border-stone-200/90 hover:border-stone-300 focus:border-brand-500";
const inputErr =
  "border-brand-400 bg-white focus:border-brand-500 focus:ring-brand-500/15";

const PK_PHONE = /^(\+92|0)?3\d{2}[-\s]?\d{7}$/;

const THIS_YEAR = new Date().getFullYear();

const PAST_YEARS = Array.from({ length: 40 }, (_, i) =>
  String(THIS_YEAR - i)
);

const END_YEARS = Array.from({ length: 46 }, (_, i) =>
  String(THIS_YEAR + 6 - i)
);

const MAX_ENTRIES = 5;

/* ---------- Basic profile fields ---------- */

const profileFields = [
  {
    name: "full_name",
    label: "Full Name",
    type: "text",
    icon: User,
    placeholder: "e.g. Rashida Iqbal",
    autoComplete: "name",
    minLength: 3,
  },
  {
    name: "email",
    label: "Email Address",
    type: "email",
    icon: Mail,
    placeholder: "you@example.com",
    disabled: true,
  },
  {
    name: "phone_number",
    label: "Phone Number",
    type: "tel",
    icon: Phone,
    placeholder: "03XX-XXXXXXX",
    autoComplete: "tel",
    validate: (v) =>
      !v || PK_PHONE.test(v.trim())
        ? ""
        : "Enter a valid number, e.g. 0300-1234567.",
  },
  {
    name: "location",
    label: "City / Location",
    type: "text",
    icon: MapPin,
    placeholder: "Enter your city",
    optional: true,
  },
  {
    name: "bio",
    label: "About Me",
    type: "textarea",
    rows: 4,
    maxLength: 500,
    optional: true,
    placeholder:
      "Write 2-3 lines about yourself, your strengths and the kind of role you want.",
  },
];

/* ---------- Entry helpers ---------- */

const emptyEducation = () => ({
  institute: "",
  degree: "",
  startYear: "",
  endYear: "",
  current: false,
});

const emptyExperience = () => ({
  company: "",
  title: "",
  startYear: "",
  endYear: "",
  current: false,
});

/* ---------- Validation ---------- */

function validateEntry(e, req) {
  const err = {};

  req.forEach(([key, msg]) => {
    if (!String(e[key] || "").trim()) {
      err[key] = msg;
    }
  });

  if (!e.startYear) {
    err.startYear = "Select start year.";
  }

  if (!e.current && !e.endYear) {
    err.endYear = "Select end year.";
  }

  if (
    e.startYear &&
    e.endYear &&
    !e.current &&
    Number(e.endYear) < Number(e.startYear)
  ) {
    err.endYear = "End year can't be before start year.";
  }

  return err;
}

function validateEntries(values) {
  const educationEntries = values.education || [];
  const hasEducationEntry = educationEntries.some(
    (entry) =>
      [entry.institute, entry.degree, entry.startYear, entry.endYear].some(
        (value) => String(value || "").trim()
      ) || entry.current
  );
  const education = educationEntries.map((e) =>
    validateEntry(e, [
      ["institute", "Enter institute name."],
      ["degree", "Enter degree or program."],
    ])
  );

  const experience = values.is_fresher
    ? []
    : (values.experience || []).map((e) =>
        validateEntry(e, [
          ["company", "Enter company name."],
          ["title", "Enter job title."],
        ])
      );

  const generalMessages = [];

  if (!hasEducationEntry) {
    generalMessages.push("Please add at least one education entry.");
  }
  if (!values.is_fresher && !(values.experience || []).length) {
    generalMessages.push(
      'Please add at least one experience entry, or select "I have no work experience.".'
    );
  }

  const hasError =
    generalMessages.length > 0 ||
    education.some((o) => Object.keys(o).length) ||
    experience.some((o) => Object.keys(o).length);

  return {
    education,
    experience,
    general: generalMessages.join(" "),
    hasError,
  };
}

function hasProfileDetails(values) {
  const basicDetails = profileFields
    .filter((field) => !field.disabled)
    .some((field) => String(values[field.name] || "").trim());
  const educationDetails = (values.education || []).some((entry) =>
    [entry.institute, entry.degree, entry.startYear, entry.endYear].some(
      (value) => String(value || "").trim()
    )
  );
  const experienceDetails = (values.experience || []).some((entry) =>
    [entry.company, entry.title, entry.startYear, entry.endYear].some(
      (value) => String(value || "").trim()
    )
  );

  return (
    basicDetails ||
    educationDetails ||
    experienceDetails ||
    Boolean(values.photo)
  );
}

/* ---------- Small UI components ---------- */

function Field({ label, error, children }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-slate-800">
        {label}
      </span>

      {children}

      {error && (
        <span className="mt-2 block text-sm font-semibold text-brand-700">
          {error}
        </span>
      )}
    </label>
  );
}

function YearSelect({
  value,
  onChange,
  options,
  placeholder,
  error,
  disabled,
}) {
  return (
    <div className="relative">
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputBase} appearance-none pr-10 disabled:cursor-not-allowed disabled:bg-stone-100/80 disabled:opacity-60 ${
          value ? "text-slate-800" : "text-stone-400"
        } ${error ? inputErr : inputOk}`}
      >
        <option value="">{placeholder}</option>

        {options.map((y) => (
          <option key={y} value={y} className="text-slate-800">
            {y}
          </option>
        ))}
      </select>
      <ChevronDown
        size={16}
        className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
      />
    </div>
  );
}

/* ---------- Reusable Education / Experience section ---------- */

function EntrySection({
  title,
  icon: Icon,
  addLabel,
  items,
  errors = [],
  onChange,
  newItem,
  config,
  disabledNote,
}) {
  const update = (i, patch) =>
    onChange(items.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));

  const remove = (i) => onChange(items.filter((_, idx) => idx !== i));

  return (
    <div>
      <div className="mb-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
            <Icon size={17} />
          </span>
          <h3 className="text-base font-extrabold tracking-tight text-slate-900">
            {title}
          </h3>
        </div>

        {!disabledNote && items.length > 0 && (
          <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 tabular-nums">
            {items.length} / {MAX_ENTRIES}
          </span>
        )}
      </div>

      {disabledNote ? (
        <p className="rounded-2xl border border-stone-200/80 bg-stone-50/80 px-4 py-3.5 text-sm text-slate-500">
          {disabledNote}
        </p>
      ) : (
        <div className="space-y-4">
          {items.map((it, i) => {
            const er = errors[i] || {};

            return (
              <div
                key={i}
                className="rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs transition hover:border-stone-300 sm:p-5"
              >
                <div className="mb-4 flex items-center justify-between border-b border-stone-100 pb-2.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    {title} #{i + 1}
                  </span>

                  <button
                    type="button"
                    onClick={() => remove(i)}
                    aria-label={`Remove ${title} ${i + 1}`}
                    className="rounded-xl p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <Field
                    label={config.primaryLabel}
                    error={er[config.primaryKey]}
                  >
                    <input
                      value={it[config.primaryKey]}
                      onChange={(e) =>
                        update(i, {
                          [config.primaryKey]: e.target.value,
                        })
                      }
                      placeholder={config.primaryPlaceholder}
                      className={`${inputBase} ${
                        er[config.primaryKey] ? inputErr : inputOk
                      }`}
                    />
                  </Field>

                  <Field
                    label={config.secondaryLabel}
                    error={er[config.secondaryKey]}
                  >
                    <input
                      value={it[config.secondaryKey]}
                      onChange={(e) =>
                        update(i, {
                          [config.secondaryKey]: e.target.value,
                        })
                      }
                      placeholder={config.secondaryPlaceholder}
                      className={`${inputBase} ${
                        er[config.secondaryKey] ? inputErr : inputOk
                      }`}
                    />
                  </Field>

                  <Field label="Start Year" error={er.startYear}>
                    <YearSelect
                      value={it.startYear}
                      options={PAST_YEARS}
                      placeholder="Select year"
                      error={er.startYear}
                      onChange={(v) => update(i, { startYear: v })}
                    />
                  </Field>

                  <Field label="End Year" error={er.endYear}>
                    <YearSelect
                      value={it.current ? "" : it.endYear}
                      options={END_YEARS}
                      placeholder={
                        it.current ? config.currentText : "Select year"
                      }
                      error={er.endYear}
                      disabled={it.current}
                      onChange={(v) => update(i, { endYear: v })}
                    />
                  </Field>
                </div>

                <label className="mt-4 inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={it.current}
                    onChange={(e) =>
                      update(i, {
                        current: e.target.checked,
                        endYear: "",
                      })
                    }
                    className="h-4 w-4 rounded border-stone-300 accent-brand-500"
                  />

                  {config.currentText}
                </label>
              </div>
            );
          })}

          {items.length < MAX_ENTRIES && (
            <button
              type="button"
              onClick={() => onChange([...items, newItem()])}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-stone-300 bg-stone-50/70 px-4 py-3 text-sm font-bold text-brand-600 transition hover:border-brand-400 hover:bg-brand-50/70"
            >
              <Plus size={16} />
              {addLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/* ---------- Helper to get stored user email/name fallback ---------- */

const getStoredUserFallback = () => {
  try {
    const raw =
      localStorage.getItem("careerFluxUser") ||
      sessionStorage.getItem("careerFluxUser");
    if (!raw) return { full_name: "", email: "" };
    const parsed = JSON.parse(raw);
    const u = parsed.user || parsed.data?.user || parsed;
    return {
      full_name: u?.name || "",
      email: u?.email || "",
    };
  } catch {
    return { full_name: "", email: "" };
  }
};

/* ---------- Job Seeker Profile Page ---------- */

export default function JobSeekerProfileForm({ onNavigate: propOnNavigate }) {
  const outlet = useOutletContext() || {};
  const navigate = useNavigate();
  const handleNavigate = (tab) => {
    if (typeof propOnNavigate === "function") {
      propOnNavigate(tab);
      return;
    }
    if (typeof outlet.onNavigate === "function") {
      outlet.onNavigate(tab);
      return;
    }
    if (tab === "My Skills") {
      navigate("/jobseekerdashboard/skills");
    }
  };

  const [externalToast, setExternalToast] = useState(null);
  const [saving, setSaving] = useState(false);
  const [fetching, setFetching] = useState(true);

  const fallbackUser = getStoredUserFallback();

  const [profile, setProfile] = useState({
    full_name: fallbackUser.full_name,
    email: fallbackUser.email,
    phone_number: "",
    location: "",
    bio: "",
    education: [emptyEducation()],
    experience: [],
    is_fresher: false,
    photo: "",
  });

  const [entryErrors, setEntryErrors] = useState({
    education: [],
    experience: [],
    general: "",
  });

  /* ---------- Fetch live profile from MongoDB on load ---------- */
  useEffect(() => {
    const fetchProfileFromDB = async () => {
      try {
        const token = getJobSeekerProfileToken();

        if (!token) {
          setFetching(false);
          return;
        }

        const { response, data } = await fetchJobSeekerProfile(token);

        if (response.ok && data.profile) {
          setProfile((prev) => ({
            ...prev,
            ...data.profile,
            email: data.profile.email || prev.email,
            education:
              data.profile.education && data.profile.education.length > 0
                ? data.profile.education
                : [emptyEducation()],
            experience: data.profile.experience || [],
          }));
        }
      } catch (err) {
        console.error("Failed to fetch job seeker profile:", err);
        setExternalToast({
          type: "error",
          text: "Unable to load profile data from server.",
          id: Date.now(),
        });
      } finally {
        setFetching(false);
      }
    };

    fetchProfileFromDB();
  }, []);

  /* ---------- Save profile to MongoDB ---------- */
  const handleSubmit = async (values) => {
    setSaving(true);
    setEntryErrors({ education: [], experience: [], general: "" });

    const result = validateEntries(values);
    setEntryErrors(result);

    if (result.hasError) {
      setSaving(false);
      setExternalToast({
        type: "error",
        text:
          result.general ||
          Object.values(result.education[0] || {})[0] ||
          Object.values(result.experience[0] || {})[0] ||
          "Please complete your profile before saving.",
        id: Date.now(),
      });
      return false;
    }

    try {
      const token = getJobSeekerProfileToken();
      const { response, data } = await saveJobSeekerProfile(values, token);

      if (!response.ok) {
        throw new Error(data.message || "Failed to save profile");
      }

      if (data.profile) {
        setProfile((prev) => ({ ...prev, ...data.profile }));
      }

      window.dispatchEvent(new Event("careerFluxProfileUpdate"));
      return true;
    } catch (err) {
      console.error("Profile save error:", err);
      const msg = err.message || "Network error.";
      setExternalToast({
        type: "error",
        text: msg,
        id: Date.now(),
      });
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitAttempt = (values) => {
    setEntryErrors((prev) => ({
      ...prev,
      general: hasProfileDetails(values)
        ? ""
        : "Please complete your profile before saving.",
    }));
  };

  return (
    <div className="space-y-5 font-sans">
      {fetching ? (
        <div className="rounded-3xl border border-stone-200/90 bg-white p-8 text-center text-sm font-semibold text-slate-500 shadow-2xs">
          Loading your profile...
        </div>
      ) : (
        <ConfigForm
          key={profile._id || "profile-form"}
          title="My Profile"
          description="Keep your details up to date so employers and our AI can match you better."
          submitPlacement="none"
          successMessage="Your profile details were updated successfully."
          externalToast={externalToast}
          fields={profileFields}
          initialValues={{
            education: [emptyEducation()],
            experience: [],
            is_fresher: false,
            photo: "",
            ...profile,
          }}
          onSubmit={handleSubmit}
          onSubmitAttempt={handleSubmitAttempt}
          before={({ values, setValue }) => (
            <ProfilePhotoUpload
              photo={values.photo}
              setPhoto={(p) => setValue("photo", p)}
            />
          )}
          after={({ values, setValue }) => (
            <div className="space-y-8 pt-2">
              <EntrySection
                title="Education"
                icon={GraduationCap}
                addLabel="Add another education"
                items={values.education || []}
                errors={entryErrors.education}
                onChange={(v) => setValue("education", v)}
                newItem={emptyEducation}
                config={{
                  primaryKey: "institute",
                  primaryLabel: "Institute / University",
                  primaryPlaceholder: "e.g. University of the Punjab",
                  secondaryKey: "degree",
                  secondaryLabel: "Degree / Program",
                  secondaryPlaceholder: "e.g. BS Computer Science",
                  currentText: "Currently studying",
                }}
              />

              <div className="border-t border-stone-100 pt-6">
                <label className="mb-4 flex cursor-pointer items-center gap-3 rounded-2xl border border-stone-200/90 bg-stone-50/80 px-4 py-3.5 text-sm font-semibold text-slate-800 transition hover:border-stone-300 hover:bg-stone-50">
                  <input
                    type="checkbox"
                    checked={Boolean(values.is_fresher)}
                    onChange={(e) => {
                      setValue("is_fresher", e.target.checked);

                      if (e.target.checked) {
                        setValue("experience", []);
                      }
                    }}
                    className="h-4 w-4 rounded border-stone-300 accent-brand-500"
                  />
                  I have no work experience.
                </label>

                <EntrySection
                  title="Experience"
                  icon={Building2}
                  addLabel="Add another experience"
                  items={values.experience || []}
                  errors={entryErrors.experience}
                  onChange={(v) => setValue("experience", v)}
                  newItem={emptyExperience}
                  disabledNote={
                    values.is_fresher
                      ? "Marked as having no work experience. Untick the box above to add work experience."
                      : ""
                  }
                  config={{
                    primaryKey: "company",
                    primaryLabel: "Company",
                    primaryPlaceholder: "e.g. TechSolutions",
                    secondaryKey: "title",
                    secondaryLabel: "Job Title",
                    secondaryPlaceholder: "e.g. Frontend Intern",
                    currentText: "Currently working here",
                  }}
                />
              </div>

              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="submit"
                  className="rounded-xl bg-brand-500 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-brand-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 min-w-48 px-8"
                >
                  {saving ? "Saving..." : "Save Profile"}
                </button>
              </div>

              <div className="flex flex-col gap-3 rounded-2xl border border-brand-200/70 bg-brand-50/50 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <div>
                  <p className="text-sm font-semibold text-slate-800">
                    Skills & Proof
                  </p>
                  <p className="text-xs text-slate-500">
                    GitHub projects, certificates, and skill evidence are managed separately.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleNavigate("My Skills")}
                  className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1 rounded-xl border border-brand-500/30 bg-white px-4 py-2 text-sm font-bold text-brand-600 shadow-2xs transition hover:border-brand-500 hover:bg-brand-50"
                >
                  <span>Manage Skills</span>
                  <ArrowUpRight size={15} />
                </button>
              </div>
            </div>
          )}
        />
      )}
    </div>
  );
}
