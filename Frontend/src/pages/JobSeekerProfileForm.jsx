import { useState, useEffect } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import {
  User,
  Mail,
  Phone,
  MapPin,
  Globe,
  Home,
  Plus,
  Trash2,
  GraduationCap,
  Building2,
  ChevronDown,
  CalendarDays,
  BriefcaseBusiness,
  ArrowUpRight,
} from "lucide-react";

import ConfigForm from "../components/FormLayout";
import ProfilePhotoUpload from "../components/jobseeker/profile/ProfilePhotoUpload";
import {
  COUNTRIES,
  COUNTRY_BY_NAME,
  DEFAULT_COUNTRY,
  DEFAULT_PHONE_CODE,
  PhoneCodePicker,
  validatePhoneForCode,
  toE164,
} from "../components/ProfileLocationPhoneFields";
import { todayISO } from "../utils/date";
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

/* ---------- Constants ---------- */

const THIS_YEAR = new Date().getFullYear();
const MAX_ENTRIES = 5;
const MIN_DATE = "1950-01-01";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

// Suggestions for the city box. Any other city can still be typed freely.
// For a complete worldwide list, swap this for the "country-state-city" package.
const CITIES = {
  Pakistan: [
    "Lahore", "Karachi", "Islamabad", "Rawalpindi", "Faisalabad", "Multan",
    "Peshawar", "Quetta", "Gujranwala", "Sialkot", "Hyderabad", "Sargodha",
    "Bahawalpur", "Abbottabad", "Sukkur", "Gujrat", "Sahiwal", "Mardan",
    "Rahim Yar Khan", "Jhelum",
  ],
  India: ["Delhi", "Mumbai", "Bengaluru", "Hyderabad", "Chennai", "Kolkata", "Pune"],
  "United Arab Emirates": ["Dubai", "Abu Dhabi", "Sharjah", "Ajman"],
  "Saudi Arabia": ["Riyadh", "Jeddah", "Dammam", "Mecca", "Medina"],
  "United Kingdom": ["London", "Manchester", "Birmingham", "Glasgow", "Leeds"],
  "United States": ["New York", "Los Angeles", "Chicago", "Houston", "San Francisco"],
  Canada: ["Toronto", "Vancouver", "Montreal", "Calgary", "Ottawa"],
};

/* ---------- Date helpers (all dates are stored as "YYYY-MM-DD") ---------- */

const pad = (n) => String(n).padStart(2, "0");
const toISO = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;

const parseISO = (s) => {
  if (!s) return null;
  const [y, m, d] = String(s).split("-").map(Number);
  if (!y || !m || !d) return null;
  return { y, m: m - 1, d };
};

const addYearsISO = (years) => {
  const t = new Date();
  return toISO(t.getFullYear() + years, 11, 31);
};

const formatDisplay = (iso) => {
  const p = parseISO(iso);
  return p ? `${pad(p.d)} ${MONTHS[p.m].slice(0, 3)} ${p.y}` : "";
};

/* ---------- Basic profile fields (rendered by ConfigForm) ---------- */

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
];

/* Fields rendered by ContactSection (used by hasProfileDetails) */
const contactKeys = [
  "target_role",
  "phone_number",
  "country",
  "city",
  "address",
  "bio",
];

/* ---------- Entry helpers ---------- */

const emptyEducation = () => ({
  institute: "",
  degree: "",
  startDate: "",
  endDate: "",
  current: false,
});

const emptyExperience = () => ({
  company: "",
  title: "",
  startDate: "",
  endDate: "",
  current: false,
  description: "",
});

/* Old profiles only had years. Turn them into dates so the calendar can show them. */
const normalizeEntry = (e = {}) => ({
  ...e,
  startDate: e.startDate || (e.startYear ? `${e.startYear}-01-01` : ""),
  endDate:
    e.endDate || (!e.current && e.endYear ? `${e.endYear}-12-31` : ""),
  current: Boolean(e.current),
});

function normalizeProfile(p = {}) {
  let phone = p.phone_number || "";
  let phoneCode = p.phone_code || "";

  // Older profiles may have stored the +92 inside the number itself
  if (!phoneCode && phone.startsWith("+92")) {
    phone = phone.replace(/^\+92/, "");
    phoneCode = "+92";
  }

  return {
    ...p,
    phone_number: phone,
    phone_code: phoneCode || DEFAULT_PHONE_CODE,
    country: p.country || DEFAULT_COUNTRY,
    // "location" used to hold the city
    city: p.city || p.location || "",
    address: p.address || "",
    target_role: p.target_role || "",
    education:
      p.education && p.education.length > 0
        ? p.education.map(normalizeEntry)
        : [emptyEducation()],
    experience: (p.experience || []).map((e) => ({
      description: "",
      ...normalizeEntry(e),
    })),
  };
}

/* Keep old year fields filled in so the existing backend/API keeps working */
const withYears = (e) => ({
  ...e,
  startYear: e.startDate ? e.startDate.slice(0, 4) : "",
  endYear: !e.current && e.endDate ? e.endDate.slice(0, 4) : "",
});

/* ---------- Validation ---------- */

function validateEntry(e, req, maxEnd) {
  const err = {};

  req.forEach(([key, msg]) => {
    if (!String(e[key] || "").trim()) {
      err[key] = msg;
    }
  });

  if (!e.startDate) {
    err.startDate = "Select start date.";
  } else if (e.startDate > todayISO()) {
    err.startDate = "Start date can't be in the future.";
  } else if (e.startDate < MIN_DATE) {
    err.startDate = "Start date is too far in the past.";
  }

  if (!e.current) {
    if (!e.endDate) {
      err.endDate = "Select end date.";
    } else if (e.startDate && e.endDate <= e.startDate) {
      err.endDate = "End date must be after the start date.";
    } else if (e.endDate > maxEnd) {
      err.endDate = "End date is too far in the future.";
    }
  }

  return err;
}

function validateEntries(values) {
  const educationEntries = values.education || [];
  const hasEducationEntry = educationEntries.some(
    (entry) =>
      [entry.institute, entry.degree, entry.startDate, entry.endDate].some(
        (value) => String(value || "").trim()
      ) || entry.current
  );

  const education = educationEntries.map((e) =>
    validateEntry(
      e,
      [
        ["institute", "Enter institute name."],
        ["degree", "Enter degree or program."],
      ],
      addYearsISO(8) // expected graduation can be a few years ahead
    )
  );

  const experience = values.is_fresher
    ? []
    : (values.experience || []).map((e) =>
        validateEntry(
          e,
          [
            ["company", "Enter company name."],
            ["title", "Enter job title."],
          ],
          todayISO() // past jobs can't end in the future
        )
      );

  const contact = {};
  const phoneError = validatePhoneForCode(
    values.phone_code || DEFAULT_PHONE_CODE,
    values.phone_number,
  );
  if (phoneError) contact.phone_number = phoneError;
  if (!String(values.country || "").trim()) {
    contact.country = "Select your country.";
  }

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
    Object.keys(contact).length > 0 ||
    education.some((o) => Object.keys(o).length) ||
    experience.some((o) => Object.keys(o).length);

  return {
    education,
    experience,
    contact,
    general: generalMessages.join(" "),
    hasError,
  };
}

function hasProfileDetails(values) {
  const basicDetails =
    profileFields
      .filter((field) => !field.disabled)
      .some((field) => String(values[field.name] || "").trim()) ||
    contactKeys.some((key) => {
      // country defaults to Pakistan, so it only counts once a city/address exists
      if (key === "country") return false;
      return String(values[key] || "").trim();
    });
  const educationDetails = (values.education || []).some((entry) =>
    [entry.institute, entry.degree, entry.startDate, entry.endDate].some(
      (value) => String(value || "").trim()
    )
  );
  const experienceDetails = (values.experience || []).some((entry) =>
    [entry.company, entry.title, entry.startDate, entry.endDate].some(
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

function Field({ label, error, optional, required, plain, children }) {
  // "plain" renders a div instead of a label. Needed for the calendar popup,
  // otherwise clicks inside the popup are forwarded to the trigger button.
  const Wrapper = plain ? "div" : "label";

  return (
    <Wrapper className="block">
      <span className="mb-2 block text-sm font-semibold text-slate-800">
        {label}
        {required && (
          <span className="ml-1 text-red-500" aria-hidden="true">
            *
          </span>
        )}
        {optional && (
          <span className="ml-1.5 text-xs font-medium text-stone-400">
            (optional)
          </span>
        )}
      </span>

      {children}

      {error && (
        <span className="mt-2 block text-sm font-semibold text-brand-700">
          {error}
        </span>
      )}
    </Wrapper>
  );
}

function SelectBox({ value, onChange, children, error, icon: Icon, className }) {
  return (
    <div className={`relative ${className || ""}`}>
      {Icon && (
        <Icon
          size={18}
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-brand-500"
        />
      )}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputBase} appearance-none pr-10 ${
          Icon ? "pl-11" : ""
        } ${value ? "text-slate-800" : "text-stone-400"} ${
          error ? inputErr : inputOk
        }`}
      >
        {children}
      </select>
      <ChevronDown
        size={16}
        className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
      />
    </div>
  );
}

/* ---------- Date field (same calendar as the Post Job form) ---------- */

function DatePicker({ value, onChange, placeholder, error, disabled }) {
  return (
    <span className="relative block">
      <CalendarDays
        size={18}
        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-brand-500"
      />

      {disabled ? (
        <input
          type="text"
          disabled
          value=""
          placeholder={placeholder}
          className={`${inputBase} cursor-not-allowed pl-11 pr-4 opacity-60 ${inputOk}`}
        />
      ) : (
        <input
          type="date"
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={Boolean(error)}
          className={`${inputBase} pl-11 pr-4 ${error ? inputErr : inputOk}`}
        />
      )}
    </span>
  );
}

/* ---------- Contact, location and about section ---------- */

function ContactSection({ values, setValue, errors = {} }) {
  const country = values.country || "";
  const cities = CITIES[country] || [];
  const [phoneState, setPhoneState] = useState("saved");
  const phoneError =
    phoneState === "typing"
      ? ""
      : phoneState === "blurred"
        ? validatePhoneForCode(values.phone_code || DEFAULT_PHONE_CODE, values.phone_number)
        : errors.phone_number;

  const onCountryChange = (name) => {
    setValue("country", name);
    setValue("city", ""); // city belongs to the country, so reset it

    const c = COUNTRY_BY_NAME[name];
    if (c) {
      setValue("phone_code", c.dial); // phone code follows the country
      setPhoneState(values.phone_number ? "blurred" : "typing");
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field label="Country" required error={errors.country}>
          <SelectBox
            icon={Globe}
            value={country}
            onChange={onCountryChange}
          >
            <option value="">Select country</option>
            {COUNTRIES.map((c) => (
              <option key={c.name} value={c.name} className="text-slate-800">
                {c.name}
              </option>
            ))}
          </SelectBox>
        </Field>

        <Field label="City" optional>
          <div className="relative">
            <MapPin
              size={18}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-brand-500"
            />
            <input
              list="city-options"
              value={values.city || ""}
              onChange={(e) => setValue("city", e.target.value)}
              placeholder={
                cities.length ? "Select or type your city" : "Enter your city"
              }
              autoComplete="address-level2"
              className={`${inputBase} pl-11 ${inputOk}`}
            />
            <datalist id="city-options">
              {cities.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <Field label="Phone Number" optional plain error={phoneError}>
        <div className="flex gap-2">
          <PhoneCodePicker
            value={values.phone_code || DEFAULT_PHONE_CODE}
            country={values.country}
            onChange={(v) => {
              setPhoneState(values.phone_number ? "blurred" : "typing");
              setValue("phone_code", v);
            }}
            error={phoneError}
          />

          <div className="relative min-w-0 flex-1">
            <Phone
              size={18}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-brand-500"
            />
            <input
              type="tel"
              value={values.phone_number || ""}
              onChange={(e) => {
                setPhoneState("typing");
                setValue("phone_number", e.target.value);
              }}
              onBlur={() => setPhoneState("blurred")}
              placeholder={
                (values.phone_code || DEFAULT_PHONE_CODE) === "+92"
                  ? "300-1234567"
                  : "Phone number"
              }
              autoComplete="tel-national"
              className={`${inputBase} pl-11 ${
                phoneError ? inputErr : inputOk
              }`}
            />
          </div>
        </div>
      </Field>

        <Field label="Target Job Role" optional>
          <div className="relative">
            <BriefcaseBusiness
              size={18}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-brand-500"
            />
            <input
              value={values.target_role || ""}
              onChange={(e) => setValue("target_role", e.target.value)}
              placeholder="e.g. Frontend Developer"
              maxLength={80}
              className={`${inputBase} pl-11 ${inputOk}`}
            />
          </div>
        </Field>
      </div>

      <Field label="Address" optional>
        <div className="relative">
          <Home
            size={18}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-brand-500"
          />
          <input
            maxLength={250}
            value={values.address || ""}
            onChange={(e) => setValue("address", e.target.value)}
            placeholder="House / street, area"
            autoComplete="street-address"
            className={`${inputBase} pl-11 ${inputOk}`}
          />
        </div>
      </Field>

      <Field label="About Me" optional>
        <textarea
          rows={4}
          maxLength={500}
          value={values.bio || ""}
          onChange={(e) => setValue("bio", e.target.value)}
          placeholder="Write 2-3 lines about yourself, your strengths and the kind of role you want."
          className={`${inputBase} ${inputOk}`}
        />
        <span className="mt-1.5 block text-right text-xs font-medium text-stone-400 tabular-nums">
          {(values.bio || "").length} / 500
        </span>
      </Field>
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
            const saved = errors[i] || {};
            const live = {};
            if (it.startDate && it.startDate > todayISO()) {
              live.startDate = "Start date can't be in the future.";
            } else if (it.startDate && it.startDate < MIN_DATE) {
              live.startDate = "Start date is too far in the past.";
            }
            if (!it.current && it.endDate) {
              if (it.startDate && it.endDate <= it.startDate) {
                live.endDate = "End date must be after the start date.";
              } else if (it.endDate > config.endMax()) {
                live.endDate = "End date is too far in the future.";
              }
            }
            const er = { ...saved, ...live };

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

                  <Field label="Start Date" required error={er.startDate}>
                    <DatePicker
                      value={it.startDate}
                      placeholder="Select date"
                      error={er.startDate}
                      onChange={(v) => update(i, { startDate: v })}
                    />
                  </Field>

                  <Field label="End Date" required={!it.current} error={er.endDate}>
                    <DatePicker
                      value={it.current ? "" : it.endDate}
                      placeholder={
                        it.current ? config.currentText : "Select date"
                      }
                      error={er.endDate}
                      disabled={it.current}
                      onChange={(v) => update(i, { endDate: v })}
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
                        endDate: "",
                      })
                    }
                    className="h-4 w-4 rounded border-stone-300 accent-brand-500"
                  />

                  {config.currentText}
                </label>

                {config.showDescription && (
                  <div className="mt-4">
                    <Field label="Job Description" optional>
                      <textarea
                        rows={3}
                        maxLength={1000}
                        value={it.description || ""}
                        onChange={(e) =>
                          update(i, { description: e.target.value })
                        }
                        placeholder="Briefly describe your role, responsibilities and achievements."
                        className={`${inputBase} resize-none ${inputOk}`}
                      />
                      <span className="mt-1.5 block text-right text-xs font-medium text-stone-400 tabular-nums">
                        {(it.description || "").length} / 1000
                      </span>
                    </Field>
                  </div>
                )}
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
    phone_code: DEFAULT_PHONE_CODE,
    phone_number: "",
    country: DEFAULT_COUNTRY,
    city: "",
    address: "",
    target_role: "",
    bio: "",
    education: [emptyEducation()],
    experience: [],
    is_fresher: false,
    photo: "",
  });

  const [entryErrors, setEntryErrors] = useState({
    education: [],
    experience: [],
    contact: {},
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
            ...normalizeProfile(data.profile),
            email: data.profile.email || prev.email,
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
    setEntryErrors({ education: [], experience: [], contact: {}, general: "" });

    const result = validateEntries(values);
    setEntryErrors(result);

    if (result.hasError) {
      setSaving(false);
      setExternalToast({
        type: "error",
        text:
          result.general ||
          Object.values(result.contact || {})[0] ||
          Object.values(result.education.find((o) => Object.keys(o).length) || {})[0] ||
          Object.values(result.experience.find((o) => Object.keys(o).length) || {})[0] ||
          "Please complete your profile before saving.",
        id: Date.now(),
      });
      return false;
    }

    try {
      const token = getJobSeekerProfileToken();

      const payload = {
        ...values,
        phone_e164: toE164(values.phone_code, values.phone_number),
        // "location" is kept in sync with city for anything still reading it
        location: values.city || "",
        education: (values.education || []).map(withYears),
        experience: (values.experience || []).map(withYears),
      };

      const { response, data } = await saveJobSeekerProfile(payload, token);

      if (!response.ok) {
        throw new Error(data.message || "Failed to save profile");
      }

      if (data.profile) {
        setProfile((prev) => ({ ...prev, ...normalizeProfile(data.profile) }));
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
              <ContactSection
                values={values}
                setValue={setValue}
                errors={entryErrors.contact}
              />

              <div className="border-t border-stone-100 pt-6">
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
                    endMax: () => addYearsISO(8),
                  }}
                />
              </div>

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
                    endMax: todayISO,
                    showDescription: true,
                  }}
                />
              </div>

              {/* Action buttons: same size, same row, centred */}
              <div className="border-t border-stone-100 pt-6">
                <div className="flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
                  <button
                    type="button"
                    onClick={() => handleNavigate("My Skills")}
                    className="inline-flex h-12 min-w-52 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-brand-500/30 bg-white px-8 text-sm font-bold text-brand-600 shadow-2xs transition hover:border-brand-500 hover:bg-brand-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-300"
                  >
                    <span>Manage Skills</span>
                    <ArrowUpRight size={15} />
                  </button>

                  <button
                    type="submit"
                    className="inline-flex h-12 min-w-52 items-center justify-center rounded-xl bg-brand-500 px-8 text-sm font-bold text-white transition-colors hover:bg-brand-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-300"
                  >
                    {saving ? "Saving..." : "Save Profile"}
                  </button>
                </div>

                <p className="mt-3 text-center text-xs text-slate-500">
                  Skills, GitHub projects and certificates are managed
                  separately under Manage Skills.
                </p>
              </div>
            </div>
          )}
        />
      )}
    </div>
  );
}
