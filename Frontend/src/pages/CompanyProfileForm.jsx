import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight, Building, Building2, Calendar, Factory, Globe, Landmark, Mail, MapPin, Users,
} from "lucide-react";
import FormLayout from "../components/FormLayout";
import {
  countryFieldConfig,
  phoneFieldConfig,
  toE164,
} from "../components/ProfileLocationPhoneFields";

const fields = [
  {
    name: "logo", label: "Company Logo", type: "file", full: true,
    requiredMessage: "Please upload your company logo.",
    render: ({ label, value, setValue, error }) => (
      <LogoUpload label={label} logo={value} setLogo={setValue} error={error} />
    ),
  },
  { name: "companyName", label: "Company Name", icon: Building2, placeholder: "e.g. TechCorp Solutions Inc.", autoComplete: "organization" },
  {
    name: "establishedDate", label: "Date Established", type: "date", icon: Calendar,
    requiredMessage: "Please select the date your company was established.",
    invalidMessage: "The established date cannot be in the future.",
  },
  {
    name: "ownership", label: "Ownership Type", type: "select", icon: Landmark, placeholder: "Select ownership type",
    options: ["Private Limited", "Public Limited", "Sole Proprietorship", "Partnership", "Government / Public Sector", "Non-Profit / NGO", "Startup"],
  },
  {
    name: "size", label: "Company Size", type: "select", icon: Users, placeholder: "Select company size",
    options: ["1 - 10 Employees", "11 - 50 Employees", "51 - 200 Employees", "201 - 500 Employees", "501 - 1000 Employees", "1000+ Employees"],
  },
  {
    name: "industry", label: "Industry Sector", type: "select", icon: Factory, placeholder: "Select industry",
    options: [
      "Information Technology", "Software & Cloud", "Banking & Finance", "Healthcare", "Education",
      "Manufacturing", "Retail & E-commerce", "Telecommunications", "Construction & Real Estate",
      "Marketing & Advertising", "Other",
    ],
  },
  // { name: "department", label: "Department", icon: Layers, placeholder: "e.g. Human Resources" },
    { name: "website", label: "Company Website URL", type: "url", icon: Globe, placeholder: "https://yourcompany.com", optional: true },
  countryFieldConfig("contactPhoneCode"),
   { name: "city", label: "City", icon: MapPin, placeholder: "City", requiredMessage: "Please enter your city." },
  { name: "address", label: "Office Address", icon: Building, placeholder: "Street, building, area", requiredMessage: "Please enter your office address.", autoComplete: "street-address" },
  
  { name: "contactEmail", label: "Company Contact Email", type: "email", icon: Mail, placeholder: "hr@yourcompany.com", autoComplete: "email" },
  phoneFieldConfig({
    name: "contactPhone",
    codeField: "contactPhoneCode",
    label: "Company Phone Number",
    requiredMessage: "Company phone number is required.",
  }),
  {
    name: "bio", label: "About Company Bio", type: "textarea", maxLength: 600, minLength: 30,
    placeholder: "Tell candidates what your company does, your culture and what makes it a great place to work.",
    invalidMessage: "Please write at least 30 characters about your company.",
  },
  {
    name: "coverImage", label: "Company Cover Image", type: "file", accept: "image/png,image/jpeg",
    maxSizeMB: 2, typeLabel: "PNG or JPG image",
  },
];

function LogoUpload({ label, logo, setLogo, error: requiredError }) {
  const fileRef = useRef(null);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState("");
  useEffect(() => {
    if (logo instanceof File) {
      const url = URL.createObjectURL(logo);
      setPreview(url);
      return () => URL.revokeObjectURL(url);
    }
    setPreview(logo || "");
    return undefined;
  }, [logo]);
  const handleLogo = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!["image/png", "image/jpeg"].includes(file.type)) setError("Please choose a PNG or JPG image.");
      else if (file.size > 2 * 1024 * 1024) setError("Image must be 2MB or smaller.");
      else {
        setError("");
       setLogo(file);
      }
    }
    e.target.value = "";
  };

  return (
    <div className="flex items-center gap-5">
      <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-brand-200 bg-brand-50">
        {preview? (
          <img src={preview} alt="Company logo" className="h-full w-full object-cover" />
        ) : (
          <Building2 size={44} strokeWidth={1.75} className="text-brand-400" aria-label="Default company logo icon" />
        )}
      </div>
      <div>
        <p className="mb-2 text-sm font-semibold text-slate-800">{label}</p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="rounded-xl bg-stone-100 px-4 py-2.5 text-sm font-bold text-slate-800 transition-colors hover:bg-brand-50 hover:text-brand-600"
          >
            {preview ? "Change Logo" : "Upload Logo"}
          </button>
          {/* {logo && (
            <button
              type="button"
              onClick={() => { setLogo(""); setError(""); }}
              className="rounded-xl px-3 py-2.5 text-sm font-semibold text-brand-600 transition-colors hover:bg-brand-50"
            >
              Remove
            </button>
          )} */}
        </div>
        <input ref={fileRef} type="file" accept="image/png,image/jpeg" onChange={handleLogo} className="hidden" />
        <p className="mt-2 text-xs text-stone-400">Required. PNG or JPG, up to 2MB</p>
        {(error || requiredError) && (
          <p className="mt-1 text-sm font-semibold text-brand-700">{error || requiredError}</p>
        )}
      </div>
    </div>
  );
}

function PublicProfilePrompt({ onViewProfile }) {
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-brand-100 bg-brand-50 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-brand-500">
          <Building2 size={22} />
        </span>
        <div>
          <p className="text-sm font-bold text-slate-900">Company public profile</p>
          <p className="mt-0.5 text-sm text-stone-600">
            Preview how candidates see your company information and open roles.
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onViewProfile}
        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-brand-500 bg-white px-6 py-3 text-sm font-bold text-brand-600 transition-colors hover:bg-brand-500 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-300"
      >
        View Public Profile <ArrowRight size={16} />
      </button>
    </div>
  );
}

export default function CompanyProfileForm({
  initialValues,
  onSave,
  onNext,
  onViewProfile,
  completedSections,
  onCompletionChange,
}) {
  const normalizedInitialValues = {
    ...initialValues,
    country: initialValues?.country || "Pakistan",
    contactPhoneCode: initialValues?.contactPhoneCode || "+92",
    city: initialValues?.city || initialValues?.location || "",
  };
  const hasCompanyName = Boolean(normalizedInitialValues.companyName);
  const hasContactEmail = Boolean(normalizedInitialValues.contactEmail);
  const formFields = useMemo(
    () =>
      fields.map((field) => {
        if (field.name === "companyName" && hasCompanyName) {
          return { ...field, readOnly: true };
        }
        if (field.name === "contactEmail" && hasContactEmail) {
          return { ...field, readOnly: true };
        }
        return field;
      }),
    [hasCompanyName, hasContactEmail],
  );

  return (
    <FormLayout
      title="Company Profile"
      description="Company details visible to candidates applying to your jobs."
      submitLabel="Save"
      submitPlacement="bottom"
      nextLabel="Next"
      onNext={onNext}
      completedSections={completedSections}
      onCompletionChange={onCompletionChange}
      fields={formFields}
      initialValues={{ ...normalizedInitialValues, logo: normalizedInitialValues.logo || "" }}
      onSubmit={(values) => onSave({
        ...values,
        location: values.city,
        contactPhoneE164: toE164(values.contactPhoneCode, values.contactPhone),
      })}
      after={() => <PublicProfilePrompt onViewProfile={onViewProfile} />}
    />
  );
}