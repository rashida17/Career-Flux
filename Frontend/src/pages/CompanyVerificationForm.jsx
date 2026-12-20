import { useEffect, useState } from "react";
import { AlertCircle, ArrowLeft, Clock, Globe, ShieldCheck } from "lucide-react";
import FormLayout from "../components/FormLayout";
import { ProfileProgress } from "../components/FormFields";

const fields = [
  {
    name: "website",
    label: "Company Website URL",
    type: "url",
    icon: Globe,
    placeholder: "https://yourcompany.com",
    optional: true,
    full: true,
  },
  {
    name: "document",
    label: "Business Incorporation Doc / Tax Clearance (PDF)",
    type: "file",
    accept: "application/pdf",
    typeLabel: "PDF",
    maxSizeMB: 2,
    requiredMessage: "Please upload your legal document as a PDF.",
  },
];

const centerWrapper =
  "w-full " +
  // heading + description centred, title block fills the card so the back link stays left
  // "[&_form>div:first-child>div]:w-full [&_h2]:text-center " +
  // "[&_h2+p]:mx-auto [&_h2+p]:max-w-xl [&_h2+p]:text-center " +
  // fields column centred at a moderate width
  "[&_form>div:nth-child(2)]:mx-auto [&_form>div:nth-child(2)]:max-w-xl " +
  // button centred, auto width
  "[&_form>div:last-child]:flex [&_form>div:last-child]:justify-center " +
  "[&_form>div:last-child>button]:w-full [&_form>div:last-child>button]:max-w-md [&_form>div:last-child>button]:px-6";

export default function CompanyVerification({
  initialWebsite = "",
  status = "none", // "none" | "pending" | "verified" | "rejected" | "unverified"
  rejectionReason = "",
  onSubmit,
  onBack,
  completedSections,
}) {
  const [submitted, setSubmitted] = useState(false);
  const [showRejectionToast, setShowRejectionToast] = useState(false);
  const isVerified = status === "verified";
  const isPending = submitted || status === "pending";

  useEffect(() => {
    if (status !== "rejected") {
      setShowRejectionToast(false);
      return undefined;
    }

    setShowRejectionToast(true);
    const timer = setTimeout(() => setShowRejectionToast(false), 4000);
    return () => clearTimeout(timer);
  }, [status, rejectionReason]);

  if (isVerified || isPending) {
    return (
      <div className="rounded-3xl border border-stone-200 bg-white p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4 border-b border-stone-100 pb-6">
          <div>
            <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
              Company Verification
            </h1>
            <p className="mt-1 text-sm text-stone-500">
              Provide your company legal credentials to earn the official verified badge and join our trusted companies.
            </p>
          </div>
          <ProfileProgress completedSections={completedSections} />
        </div>
        <div className="mt-6 flex flex-col items-center rounded-2xl border border-stone-200 bg-stone-50 px-6 py-12 text-center">
          <span
            className={`flex h-14 w-14 items-center justify-center rounded-full ${isVerified ? "bg-emerald-100 text-emerald-600" : "bg-brand-100 text-brand-600"}`}
          >
            {isVerified ? <ShieldCheck size={28} /> : <Clock size={28} />}
          </span>
          <h3 className="mt-4 text-lg font-bold text-slate-900">
            {isVerified
              ? "Your company is verified"
              : "Verification request submitted"}
          </h3>
          <p className="mt-1 max-w-md text-sm text-stone-500">
            {isVerified
              ? "The verified badge is now shown on your company profile and job posts."
              : "Our team is reviewing your documents. This usually takes 1 to 3 business days."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={centerWrapper}>
      <FormLayout
        title="Company Verification"
        description="Provide your company legal credentials to earn the official verified badge and join our trusted companies."
        submitLabel="Submit Verification Request"
        submitPlacement="bottom"
        bottomSubmitClassName="max-w-sm"
        completedSections={completedSections}
        fields={fields}
        initialValues={{ website: initialWebsite }}
        onSubmit={async (values) => {
          // only switch to the "submitted" screen if the server accepted the request
          const ok = await onSubmit?.({
            website: values.website.trim(),
            document: values.document,
          });
          if (ok !== false) setSubmitted(true);
        }}
        headerTop={
          <>
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 transition-colors hover:text-brand-700"
              >
                <ArrowLeft size={16} /> Back to Company Profile
              </button>
            )}
          </>
        }
      />
      {showRejectionToast && status === "rejected" && (
        <div
          role="alert"
          className="fixed bottom-5 right-5 z-50 flex max-w-sm items-start gap-2 rounded-xl  bg-brand-700 px-4 py-3 text-xs text-white shadow-floating"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0 text-brand-200" />
          <div>
            <p className="font-bold">Your last verification request was not approved.</p>
            {rejectionReason && <p className="mt-1">Reason: {rejectionReason}</p>}
            {/* <p className="mt-1">Please fix this and submit a new request.</p> */}
          </div>
        </div>
      )}
    </div>
  );
}