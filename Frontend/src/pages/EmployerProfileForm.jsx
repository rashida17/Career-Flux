import { useEffect, useRef, useState } from "react";
import { Briefcase, Mail, MapPin, User } from "lucide-react";
import FormLayout from "../components/FormLayout";
import {
  countryFieldConfig,
  phoneFieldConfig,
  toE164,
} from "../components/ProfileLocationPhoneFields";

const fields = [
  { name: "fullName", label: "Full Name", icon: User, placeholder: "Your full name", autoComplete: "name" },
  { name: "jobTitle", label: "Job Title / Designation", icon: Briefcase, placeholder: "e.g. Head of Talent Acquisition" },
  countryFieldConfig("phoneCode"),
  { name: "city", label: "City", icon: MapPin, placeholder: "City", requiredMessage: "Please enter your city." },
  { name: "address", label: "Address", icon: MapPin, placeholder: "Street, building, area", optional: true, autoComplete: "street-address" },
  { name: "email", label: "Work Email", type: "email", icon: Mail, placeholder: "you@company.com", autoComplete: "email", readOnly: true },
  phoneFieldConfig({
    name: "phone",
    codeField: "phoneCode",
    label: "Direct Phone Number",
  }),
];

function PhotoUpload({ photo, setPhoto }) {
  const fileRef = useRef(null);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState("");
  useEffect(() => {
    if (photo instanceof File) {
      const url = URL.createObjectURL(photo);
      setPreview(url);
      return () => URL.revokeObjectURL(url);
    }
    setPreview(photo || "");
    return undefined;
  }, [photo]);

  const handlePhoto = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!["image/png", "image/jpeg"].includes(file.type)) {
        setError("Please choose a PNG or JPG image.");
      } else if (file.size > 2 * 1024 * 1024) {
        setError("Image must be 2MB or smaller.");
      } else {
        setError("");
        setPhoto(file);
      }
    }
    e.target.value = "";
  };

  return (
    <div className="flex items-center gap-5">
      <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-brand-200 bg-brand-50">
        {preview ? (
          <img src={preview} alt="Profile" className="h-full w-full object-cover" />
        ) : (
          <User size={44} strokeWidth={1.75} className="text-brand-400" aria-label="Default profile icon" />
        )}
      </div>
      <div>
        <p className="mb-2 text-sm font-semibold text-slate-800">Employer Photo</p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="rounded-xl bg-stone-100 px-4 py-2.5 text-sm font-bold text-slate-800 transition-colors hover:bg-brand-50 hover:text-brand-600"
          >
            {preview ? "Change Photo" : "Upload Photo"}
          </button>
        </div>
        <input ref={fileRef} type="file" accept="image/png,image/jpeg" onChange={handlePhoto} className="hidden" />
        <p className="mt-2 text-xs text-stone-400">Optional. PNG, JPG up to 2MB</p>
        {error && <p className="mt-1 text-sm font-semibold text-brand-700">{error}</p>}
      </div>
    </div>
  );
}

function getSignedInEmail() {
  const raw =
    localStorage.getItem("careerFluxUser") ||
    sessionStorage.getItem("careerFluxUser");

  if (!raw) return "";

  try {
    const parsed = JSON.parse(raw);
    const user = parsed.user || parsed.data?.user || parsed;
    return user?.email || "";
  } catch {
    return "";
  }
}

export default function EmployerProfileForm({
  initialValues,
  onSave,
  onNext,
  completedSections,
  onCompletionChange,
}) {
  const signedInEmail = getSignedInEmail();

  const handleSave = async (values) => {
    const result = await onSave?.(values);
    if (result === false) return false;
    const savedPhoto =
      result?.photo || (typeof values.photo === "string" ? values.photo : "");

    try {
      const storage = localStorage.getItem("careerFluxUser")
        ? localStorage
        : sessionStorage;
      const raw = storage.getItem("careerFluxUser");
      if (raw) {
        const parsed = JSON.parse(raw);
        const updated = parsed.user
          ? {
              ...parsed,
              user: {
                ...parsed.user,
                name: values.fullName || parsed.user.name,
                photo: savedPhoto || parsed.user.photo,
                avatar: savedPhoto || parsed.user.avatar,
              },
            }
          : {
              ...parsed,
              name: values.fullName || parsed.name,
              photo: savedPhoto || parsed.photo,
              avatar: savedPhoto || parsed.avatar,
            };
        storage.setItem("careerFluxUser", JSON.stringify(updated));
      }
    } catch (error) {
      console.error("Unable to sync employer profile with header:", error);
    }

    window.dispatchEvent(new Event("careerFluxProfileUpdate"));
    return result;
  };

  return (
    <FormLayout
      title="Employer Personal Profile"
      description="Personal hiring manager contact details for direct candidate outreach."
      submitLabel="Save"
      submitPlacement="bottom"
      nextLabel="Next"
      onNext={onNext}
      completedSections={completedSections}
      onCompletionChange={onCompletionChange}
      fields={fields}
      initialValues={{
        photo: "",
        ...initialValues,
        email: signedInEmail || initialValues?.email || "",
        country: initialValues?.country || "Pakistan",
        phoneCode: initialValues?.phoneCode || "+92",
      }}
      onSubmit={(values) => handleSave({
        ...values,
        phoneE164: toE164(values.phoneCode, values.phone),
      })}
      successMessage="Your profile was saved successfully."
      before={({ values, setValue }) => (
        <PhotoUpload photo={values.photo} setPhoto={(p) => setValue("photo", p)} />
      )}
    />
  );
}