import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown } from "lucide-react";
import { parsePhoneNumberFromString } from "libphonenumber-js/min";
import Dropdown from "./Dropdown";

const ISO = {
  Afghanistan:"AF",Algeria:"DZ",Argentina:"AR",Australia:"AU",Austria:"AT",Azerbaijan:"AZ",
  Bahrain:"BH",Bangladesh:"BD",Belgium:"BE",Bhutan:"BT",Brazil:"BR",Canada:"CA",Chile:"CL",
  China:"CN",Colombia:"CO",Czechia:"CZ",Denmark:"DK",Egypt:"EG",Ethiopia:"ET",Finland:"FI",
  France:"FR",Germany:"DE",Ghana:"GH",Greece:"GR","Hong Kong":"HK",Hungary:"HU",India:"IN",
  Indonesia:"ID",Iran:"IR",Iraq:"IQ",Ireland:"IE",Israel:"IL",Italy:"IT",Japan:"JP",Jordan:"JO",
  Kazakhstan:"KZ",Kenya:"KE",Kuwait:"KW",Lebanon:"LB",Malaysia:"MY",Maldives:"MV",Mexico:"MX",
  Morocco:"MA",Nepal:"NP",Netherlands:"NL","New Zealand":"NZ",Nigeria:"NG",Norway:"NO",
  Oman:"OM",Pakistan:"PK",Peru:"PE",Philippines:"PH",Poland:"PL",Portugal:"PT",Qatar:"QA",
  Romania:"RO",Russia:"RU","Saudi Arabia":"SA",Singapore:"SG","South Africa":"ZA","South Korea":"KR",
  Spain:"ES","Sri Lanka":"LK",Sweden:"SE",Switzerland:"CH",Taiwan:"TW",Thailand:"TH",Tunisia:"TN",
  Turkey:"TR",Ukraine:"UA","United Arab Emirates":"AE","United Kingdom":"GB","United States":"US",
  Uzbekistan:"UZ",Vietnam:"VN",
};

export const COUNTRIES = [
  ["Afghanistan","93"],["Algeria","213"],["Argentina","54"],["Australia","61"],["Austria","43"],["Azerbaijan","994"],
  ["Bahrain","973"],["Bangladesh","880"],["Belgium","32"],["Bhutan","975"],["Brazil","55"],["Canada","1"],
  ["Chile","56"],["China","86"],["Colombia","57"],["Czechia","420"],["Denmark","45"],["Egypt","20"],
  ["Ethiopia","251"],["Finland","358"],["France","33"],["Germany","49"],["Ghana","233"],["Greece","30"],
  ["Hong Kong","852"],["Hungary","36"],["India","91"],["Indonesia","62"],["Iran","98"],["Iraq","964"],
  ["Ireland","353"],["Israel","972"],["Italy","39"],["Japan","81"],["Jordan","962"],["Kazakhstan","7"],
  ["Kenya","254"],["Kuwait","965"],["Lebanon","961"],["Malaysia","60"],["Maldives","960"],["Mexico","52"],
  ["Morocco","212"],["Nepal","977"],["Netherlands","31"],["New Zealand","64"],["Nigeria","234"],["Norway","47"],
  ["Oman","968"],["Pakistan","92"],["Peru","51"],["Philippines","63"],["Poland","48"],["Portugal","351"],
  ["Qatar","974"],["Romania","40"],["Russia","7"],["Saudi Arabia","966"],["Singapore","65"],
  ["South Africa","27"],["South Korea","82"],["Spain","34"],["Sri Lanka","94"],["Sweden","46"],
  ["Switzerland","41"],["Taiwan","886"],["Thailand","66"],["Tunisia","216"],["Turkey","90"],["Ukraine","380"],
  ["United Arab Emirates","971"],["United Kingdom","44"],["United States","1"],["Uzbekistan","998"],["Vietnam","84"],
].map(([name, dial]) => ({ name, dial: `+${dial}`, iso: ISO[name] }));

export const COUNTRY_BY_NAME = Object.fromEntries(COUNTRIES.map((country) => [country.name, country]));
export const DEFAULT_COUNTRY = "Pakistan";
export const DEFAULT_PHONE_CODE = "+92";

export const inputBase =
  "w-full rounded-2xl border border-stone-200 bg-stone-50 py-3.5 text-sm font-medium text-slate-800 outline-none transition-colors focus:border-brand-400 focus:bg-white";

export function toE164(code, value) {
  let raw = String(value || "").trim().replace(/^00/, "+");
  if (!raw) return "";
  if (/.\+/.test(raw)) return "";
  if (/[A-Za-z]/.test(raw) || !/^[+\d\s\-().]+$/.test(raw)) return "";

  if (raw.startsWith("+")) {
    const parsed = parsePhoneNumberFromString(raw);
    if (
      parsed &&
      parsed.isValid() &&
      `+${parsed.countryCallingCode}` === String(code)
    ) return parsed.number;
    return "";
  }

  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  const candidates = [`${code}${digits}`];
  const withoutLeadingZeros = digits.replace(/^0+/, "");
  if (withoutLeadingZeros !== digits) {
    candidates.push(`${code}${withoutLeadingZeros}`);
  }
  for (const candidate of candidates) {
    const parsed = parsePhoneNumberFromString(candidate);
    if (parsed?.isValid()) return parsed.number;
  }
  return "";
}

export function validatePhoneForCode(code, value) {
  if (!String(value || "").trim()) return "";
  if (/[A-Za-z]/.test(String(value)) || !/^[+\d\s\-().]+$/.test(String(value))) {
    return "Enter a valid phone number.";
  }
  if (!toE164(code, value)) {
    return "Enter a valid phone number for the selected country code.";
  }
  return "";
}

export function Flag({ iso, className = "" }) {
  if (!iso) return null;
  return (
    <img
      src={`https://flagcdn.com/w40/${iso.toLowerCase()}.png`}
      srcSet={`https://flagcdn.com/w80/${iso.toLowerCase()}.png 2x`}
      alt={iso}
      loading="lazy"
      className={`h-4 w-[22px] shrink-0 rounded-[3px] border border-stone-200 object-cover ${className}`}
    />
  );
}

export function PhoneCodePicker({ value, country, onChange, error }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const btnRef = useRef(null);
  const popRef = useRef(null);
  const selected = COUNTRY_BY_NAME[country]?.dial === value
    ? COUNTRY_BY_NAME[country]
    : COUNTRIES.find((item) => item.dial === value);

  useEffect(() => {
    if (!open) return undefined;
    const insidePopup = (target) =>
      popRef.current?.contains(target) || btnRef.current?.contains(target);
    const closeOutside = (event) => {
      if (!insidePopup(event.target)) setOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    const closeOnScrollOrResize = (event) => {
      if (event.type === "resize" || !insidePopup(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    window.addEventListener("scroll", closeOnScrollOrResize, true);
    window.addEventListener("resize", closeOnScrollOrResize);
    return () => {
      document.removeEventListener("mousedown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
      window.removeEventListener("scroll", closeOnScrollOrResize, true);
      window.removeEventListener("resize", closeOnScrollOrResize);
    };
  }, [open]);

  const toggle = () => {
    if (!open) {
      const rect = btnRef.current.getBoundingClientRect();
      const width = 288;
      const height = 300;
      const left = Math.max(12, Math.min(rect.left, window.innerWidth - width - 12));
      const below = window.innerHeight - rect.bottom;
      const top = below < height && rect.top > below
        ? Math.max(12, rect.top - height - 8)
        : rect.bottom + 8;
      setPos({ top, left });
      setQuery("");
    }
    setOpen((current) => !current);
  };

  const q = query.trim().toLowerCase();
  const list = q
    ? COUNTRIES.filter((item) => item.name.toLowerCase().includes(q) || item.dial.includes(q))
    : COUNTRIES;

  return (
    <div className="w-32 shrink-0 sm:w-36">
      <button
        ref={btnRef}
        type="button"
        onClick={toggle}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Country phone code"
        className={`${inputBase} flex min-h-[50px] items-center gap-2 px-3 ${error ? "border-brand-300" : ""}`}
      >
        <Flag iso={selected?.iso} />
        <span className="flex-1 text-left">{value}</span>
        <ChevronDown size={16} className={`shrink-0 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && createPortal(
        <div ref={popRef} style={{ position: "fixed", top: pos.top, left: pos.left }} className="z-[100] w-72 rounded-2xl border border-stone-200 bg-white p-2 shadow-xl">
          <input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search country or code" className="mb-2 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-brand-400" />
          <ul role="listbox" className="max-h-60 overflow-y-auto">
            {list.map((item) => (
              <li key={item.name}>
                <button type="button" role="option" aria-selected={item.dial === value} onClick={() => { onChange(item.dial); setOpen(false); }} className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left text-sm ${item.dial === value ? "bg-brand-50 text-brand-700" : "text-slate-700 hover:bg-brand-50"}`}>
                  <Flag iso={item.iso} />
                  <span className="flex-1 truncate">{item.name}</span>
                  <span className="tabular-nums text-slate-500">{item.dial}</span>
                </button>
              </li>
            ))}
            {list.length === 0 && <li className="px-2.5 py-3 text-sm text-slate-500">No country found.</li>}
          </ul>
        </div>,
        document.body,
      )}
    </div>
  );
}

export function CountryField({ label = "Country", optional = false, error, value, setValue, codeField }) {
  return (
    <div className="block">
      <span className="mb-2 block text-sm font-semibold text-slate-800">
        {label}{!optional && <span className="ml-1 text-brand-600">*</span>}
        {optional && <span className="ml-1.5 text-xs font-medium text-stone-400">(Optional)</span>}
      </span>
      <Dropdown id={`country-${codeField}`} ariaLabel={label} value={value || ""} onChange={(country) => {
        setValue("country", country);
        const selected = COUNTRY_BY_NAME[country];
        if (selected) setValue(codeField, selected.dial);
      }} options={COUNTRIES.map((country) => ({ value: country.name, label: country.name }))} placeholder="Select country" variant="field" invalid={Boolean(error)} />
      {error && <span className="mt-2 block text-sm font-semibold text-brand-700">{error}</span>}
    </div>
  );
}

export function PhoneField({ label, optional = false, requiredMessage, error, value, code, codeField, numberField = "phone", setValue, country = "", placeholder }) {
  const [touched, setTouched] = useState(false);
  const activeCode = code || DEFAULT_PHONE_CODE;
  const shownPlaceholder = placeholder || (activeCode === "+92" ? "300 1234567" : "Phone number");
  const emptyError = optional ? "" : (requiredMessage || "Phone number is required.");
  const computedError = !String(value || "").trim()
    ? emptyError
    : validatePhoneForCode(activeCode, value);
  const shownError = (touched || error) ? (error || computedError) : "";

  return (
    <div className="block">
      <span className="mb-2 block text-sm font-semibold text-slate-800">
        {label}{!optional && <span className="ml-1 text-brand-600">*</span>}
        {optional && <span className="ml-1.5 text-xs font-medium text-stone-400">(Optional)</span>}
      </span>
      <div className="flex gap-2">
        <PhoneCodePicker value={activeCode} country={country} onChange={(dial) => setValue(codeField, dial)} error={Boolean(shownError)} />
        <input
          value={value || ""}
          onChange={(event) => setValue(numberField, event.target.value)}
          onBlur={() => setTouched(true)}
          aria-label={label}
          placeholder={shownPlaceholder}
          inputMode="tel"
          autoComplete="tel-national"
          aria-invalid={Boolean(shownError)}
          className={`${inputBase} px-4 ${shownError ? "border-brand-300" : ""}`}
        />
      </div>
      {shownError && <span className="mt-2 block text-sm font-semibold text-brand-700">{shownError}</span>}
    </div>
  );
}

export function countryFieldConfig(codeField) {
  return {
    name: "country",
    requiredMessage: "Please select your country.",
    render: ({ value, setValue, error }) => (
      <CountryField label="Country" value={value} setValue={setValue} codeField={codeField} error={error} />
    ),
  };
}

export function phoneFieldConfig({ name, codeField, label, requiredMessage = "Phone number is required.", optional = false }) {
  return {
    name,
    optional,
    requiredMessage: optional ? undefined : requiredMessage,
    validate: (value, values) => {
      if (!String(value || "").trim()) return optional ? "" : requiredMessage;
      return validatePhoneForCode(values[codeField] || DEFAULT_PHONE_CODE, value);
    },
    render: ({ value, values, setValue, error }) => (
      <PhoneField label={label} optional={optional} requiredMessage={requiredMessage} value={value} code={values[codeField] || DEFAULT_PHONE_CODE} codeField={codeField} numberField={name} country={values.country} setValue={setValue} error={error} />
    ),
  };
}
