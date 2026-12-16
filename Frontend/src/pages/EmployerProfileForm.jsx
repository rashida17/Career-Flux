import { useEffect, useMemo, useRef, useState } from "react";
import { Briefcase, Mail, Phone, User } from "lucide-react";
import FormLayout from "../components/FormLayout";

const fields = [
  { name: "fullName", label: "Full Name", icon: User, placeholder: "Your full name", autoComplete: "name" },
  { name: "jobTitle", label: "Job Title / Designation", icon: Briefcase, placeholder: "e.g. Head of Talent Acquisition" },
  { name: "email", label: "Work Email", type: "email", icon: Mail, placeholder: "you@company.com", autoComplete: "email" },
  { name: "phone", label: "Direct Phone Number", type: "tel", icon: Phone, placeholder: "+92 300 1234567", autoComplete: "tel" },
];

function PhotoUpload({ photo, setPhoto }) {
  const fileRef = useRef(null);
  const [error, setError] = useState("");

  const preview = useMemo(
    () => (photo instanceof File ? URL.createObjectURL(photo) : photo || ""),
    [photo]
  );

  useEffect(
    () => () => {
      if (photo instanceof File) URL.revokeObjectURL(preview);
    },
    [photo, preview]
  );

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

export default function EmployerProfileForm({
  initialValues,
  onSave,
  onNext,
  completedSections,
  onCompletionChange,
}) {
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
                photo: savedPhoto ?? parsed.user.photo,
                avatar: savedPhoto ?? parsed.user.avatar,
              },
            }
          : {
              ...parsed,
              name: values.fullName || parsed.name,
              photo: savedPhoto ?? parsed.photo,
              avatar: savedPhoto ?? parsed.avatar,
            };
        storage.setItem("careerFluxUser", JSON.stringify(updated));
      }
    } catch (error) {
      console.error("Unable to sync employer profile with header:", error);
    }

    window.dispatchEvent(new Event("careerFluxProfileUpdate"));
    window.dispatchEvent(new Event("careerFluxAuthChange"));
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
      initialValues={{ photo: "", ...initialValues }}
      onSubmit={handleSave}
      before={({ values, setValue }) => (
        <PhotoUpload photo={values.photo} setPhoto={(p) => setValue("photo", p)} />
      )}
    />
  );
}