import { useRef, useState, useEffect } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import {
  User,
  Mail,
  Phone,
  MapPin,
  Plus,
  Trash2,
  Pencil,
  GraduationCap,
  Building2,
  ChevronDown,
  Camera,
  ArrowUpRight,
  RotateCcw,
  RotateCw,
  FlipHorizontal2,
  FlipVertical2,
  X,
} from "lucide-react";

import ConfigForm from "../components/FormLayout";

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

const PRESET_FILTERS = [
  { id: "none", label: "Original", css: "" },
  { id: "natural", label: "Natural", css: "saturate(1.08) contrast(1.03)" },
  { id: "warm", label: "Warm", css: "sepia(0.16) saturate(1.12)" },
  { id: "crisp", label: "Crisp", css: "contrast(1.12) brightness(1.02)" },
  { id: "bw", label: "Mono", css: "grayscale(1) contrast(1.08)" },
];

/* ---------- Helper: build CSS filter string ---------- */

function buildFilterString({
  presetId = "none",
  brightness = 100,
  contrast = 100,
}) {
  const preset = PRESET_FILTERS.find((p) => p.id === presetId)?.css || "";
  const tuning = `brightness(${brightness}%) contrast(${contrast}%)`;
  return `${preset} ${tuning}`.trim();
}

/* ---------- Helper: bake full/adjusted photo into Base64 ---------- */

function bakeEditedImage(
  src,
  {
    zoom = 1,
    rotate = 0,
    panX = 0,
    panY = 0,
    flipH = false,
    flipV = false,
    presetId = "none",
    brightness = 100,
    contrast = 100,
  },
  mimeType = "image/jpeg"
) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const baseSize = Math.max(img.width, img.height, 600);
      canvas.width = baseSize;
      canvas.height = baseSize;
      const ctx = canvas.getContext("2d");

      ctx.fillStyle = "#FAF8F5";
      ctx.fillRect(0, 0, baseSize, baseSize);

      const filterStr = buildFilterString({ presetId, brightness, contrast });
      if (filterStr) {
        ctx.filter = filterStr;
      }

      // Matches object-contain inside the circular preview stage at zoom = 1
      const fitScale = Math.min(baseSize / img.width, baseSize / img.height);
      const drawW = img.width * fitScale;
      const drawH = img.height * fitScale;

      const offsetX = (panX / 100) * baseSize;
      const offsetY = (panY / 100) * baseSize;

      ctx.save();
      ctx.translate(baseSize / 2 + offsetX, baseSize / 2 + offsetY);
      ctx.rotate((rotate * Math.PI) / 180);
      ctx.scale(flipH ? -zoom : zoom, flipV ? -zoom : zoom);
      ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();

      const outputType = mimeType === "image/png" ? "image/png" : "image/jpeg";
      resolve(canvas.toDataURL(outputType, 0.94));
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });
}

/* ---------- Theme-Matched Light "Edit image" Popup Modal ---------- */

function EditImageModal({ isOpen, src, mimeType, onClose, onSave }) {
  const stageRef = useRef(null);
  const dragRef = useRef(null);

  const [activeSubTab, setActiveSubTab] = useState("crop"); // "crop" | "filter" | "adjust"
  const [zoom, setZoom] = useState(1);
  const [rotate, setRotate] = useState(0);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [presetId, setPresetId] = useState("none");
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [isDragging, setIsDragging] = useState(false);
  const [savingCrop, setSavingCrop] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setActiveSubTab("crop");
      setZoom(1);
      setRotate(0);
      setPanX(0);
      setPanY(0);
      setFlipH(false);
      setFlipV(false);
      setPresetId("none");
      setBrightness(100);
      setContrast(100);
    }
  }, [isOpen, src]);

  if (!isOpen || !src) return null;

  const filterCss = buildFilterString({ presetId, brightness, contrast });

  const handlePointerDown = (e) => {
    e.preventDefault();
    setIsDragging(true);
    dragRef.current = {
      x: e.clientX,
      y: e.clientY,
      startX: panX,
      startY: panY,
    };
  };

  const handlePointerMove = (e) => {
    if (!isDragging || !dragRef.current || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const dxPct = ((e.clientX - dragRef.current.x) / rect.width) * 100;
    const dyPct = ((e.clientY - dragRef.current.y) / rect.height) * 100;
    setPanX(Math.max(-50, Math.min(50, dragRef.current.startX + dxPct)));
    setPanY(Math.max(-50, Math.min(50, dragRef.current.startY + dyPct)));
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragRef.current = null;
  };

  const handleSave = async () => {
    setSavingCrop(true);
    try {
      const baked = await bakeEditedImage(
        src,
        {
          zoom,
          rotate,
          panX,
          panY,
          flipH,
          flipV,
          presetId,
          brightness,
          contrast,
        },
        mimeType
      );
      onSave(baked);
    } finally {
      setSavingCrop(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-3 backdrop-blur-xs sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Edit image"
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white text-slate-900 shadow-2xl">
        {/* Top Modal Header */}
        <div className="flex items-center justify-between border-b border-stone-200/80 bg-[#FAF8F5] px-5 py-4 sm:px-6">
          <h3 className="text-lg font-extrabold tracking-tight text-slate-900">
            Edit image
          </h3>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit image modal"
            className="rounded-xl p-2 text-slate-600 transition hover:bg-stone-200/70 hover:text-slate-900"
          >
            <X size={20} />
          </button>
        </div>

        {/* Main Split Body */}
        <div className="grid flex-1 grid-cols-1 overflow-y-auto md:grid-cols-12">
          {/* Left Canvas in Warm Cream/Stone Theme with Glowing White Frame */}
          <div className="relative flex min-h-[340px] items-center justify-center overflow-hidden bg-[#FAF8F5] p-6 sm:min-h-[420px] md:col-span-7">
            <div
              ref={stageRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              className={`relative flex h-68 w-68 select-none items-center justify-center overflow-hidden rounded-full border-4 border-white bg-[#FAF8F5] shadow-[0_0_0_9999px_rgba(231,229,228,0.55),0_0_24px_rgba(255,255,255,0.98)] ring-4 ring-brand-200/70 touch-none sm:h-76 sm:w-76 ${
                isDragging ? "cursor-grabbing" : "cursor-grab"
              }`}
            >
              <img
                src={src}
                alt="Editable profile preview"
                draggable={false}
                style={{
                  transform: `translate(${panX}%, ${panY}%) rotate(${rotate}deg) scale(${
                    flipH ? -zoom : zoom
                  }, ${flipV ? -zoom : zoom})`,
                  filter: filterCss || undefined,
                }}
                className="max-h-full max-w-full object-contain transition-transform duration-75"
              />
            </div>

            <span className="pointer-events-none absolute bottom-3.5 left-1/2 -translate-x-1/2 rounded-full border border-stone-200 bg-white px-3.5 py-1 text-[11px] font-semibold text-slate-700 shadow-2xs">
              Drag photo inside frame to adjust position
            </span>
          </div>

          {/* Right Controls Panel */}
          <div className="relative z-10 flex flex-col justify-between border-t border-stone-200/80 bg-white p-5 opacity-100 md:col-span-5 md:border-l md:border-t-0">
            <div>
              {/* Tabs: Crop | Filter | Adjust */}
              <div className="grid grid-cols-3 border-b border-stone-200 text-sm font-semibold">
                {[
                  { id: "crop", label: "Crop" },
                  { id: "filter", label: "Filter" },
                  { id: "adjust", label: "Adjust" },
                ].map((tab) => {
                  const active = activeSubTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveSubTab(tab.id)}
                      className={`border-b-2 pb-3 text-center transition ${
                        active
                          ? "border-brand-500 font-bold text-brand-600"
                          : "border-transparent text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {activeSubTab === "crop" && (
                <div className="mt-5 space-y-5">
                  {/* Quick Rotate & Flip Icons */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setRotate((r) => (r - 90 + 360) % 360)}
                      title="Rotate left 90°"
                      aria-label="Rotate left 90 degrees"
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-stone-200 bg-stone-50 text-slate-800 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-600"
                    >
                      <RotateCcw size={17} />
                    </button>

                    <button
                      type="button"
                      onClick={() => setRotate((r) => (r + 90) % 360)}
                      title="Rotate right 90°"
                      aria-label="Rotate right 90 degrees"
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-stone-200 bg-stone-50 text-slate-800 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-600"
                    >
                      <RotateCw size={17} />
                    </button>

                    <button
                      type="button"
                      onClick={() => setFlipH((f) => !f)}
                      title="Flip horizontal"
                      aria-label="Flip horizontal"
                      className={`flex h-10 w-10 items-center justify-center rounded-xl border transition ${
                        flipH
                          ? "border-brand-500 bg-brand-50 text-brand-600"
                          : "border-stone-200 bg-stone-50 text-slate-800 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-600"
                      }`}
                    >
                      <FlipHorizontal2 size={17} />
                    </button>

                    <button
                      type="button"
                      onClick={() => setFlipV((f) => !f)}
                      title="Flip vertical"
                      aria-label="Flip vertical"
                      className={`flex h-10 w-10 items-center justify-center rounded-xl border transition ${
                        flipV
                          ? "border-brand-500 bg-brand-50 text-brand-600"
                          : "border-stone-200 bg-stone-50 text-slate-800 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-600"
                      }`}
                    >
                      <FlipVertical2 size={17} />
                    </button>
                  </div>

                  {/* Zoom Slider */}
                  <div>
                    <div className="mb-2 flex items-center justify-between text-xs font-semibold">
                      <label htmlFor="edit-zoom" className="text-slate-800">
                        Zoom
                      </label>
                      <span className="tabular-nums text-brand-600">
                        {Math.round(zoom * 100)}%
                      </span>
                    </div>
                    <input
                      id="edit-zoom"
                      type="range"
                      min="0.5"
                      max="2.5"
                      step="0.02"
                      value={zoom}
                      onChange={(e) => setZoom(parseFloat(e.target.value))}
                      className="h-1.5 w-full cursor-pointer accent-brand-500"
                    />
                  </div>

                  {/* Rotate Slider */}
                  <div>
                    <div className="mb-2 flex items-center justify-between text-xs font-semibold">
                      <label htmlFor="edit-rotate" className="text-slate-800">
                        Rotate
                      </label>
                      <span className="tabular-nums text-brand-600">
                        {rotate}°
                      </span>
                    </div>
                    <input
                      id="edit-rotate"
                      type="range"
                      min="-180"
                      max="180"
                      step="1"
                      value={rotate}
                      onChange={(e) => setRotate(parseInt(e.target.value, 10))}
                      className="h-1.5 w-full cursor-pointer accent-brand-500"
                    />
                  </div>
                </div>
              )}

              {activeSubTab === "filter" && (
                <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {PRESET_FILTERS.map((preset) => {
                    const selected = presetId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setPresetId(preset.id)}
                        className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                          selected
                            ? "border-brand-500 bg-brand-50 text-brand-600"
                            : "border-stone-200 bg-stone-50 text-slate-800 hover:border-stone-300 hover:bg-stone-100"
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              )}

              {activeSubTab === "adjust" && (
                <div className="mt-5 space-y-5">
                  <div>
                    <div className="mb-2 flex items-center justify-between text-xs font-semibold">
                      <label htmlFor="edit-brightness" className="text-slate-800">
                        Brightness
                      </label>
                      <span className="tabular-nums text-brand-600">
                        {brightness}%
                      </span>
                    </div>
                    <input
                      id="edit-brightness"
                      type="range"
                      min="70"
                      max="130"
                      step="1"
                      value={brightness}
                      onChange={(e) =>
                        setBrightness(parseInt(e.target.value, 10))
                      }
                      className="h-1.5 w-full cursor-pointer accent-brand-500"
                    />
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between text-xs font-semibold">
                      <label htmlFor="edit-contrast" className="text-slate-800">
                        Contrast
                      </label>
                      <span className="tabular-nums text-brand-600">
                        {contrast}%
                      </span>
                    </div>
                    <input
                      id="edit-contrast"
                      type="range"
                      min="70"
                      max="130"
                      step="1"
                      value={contrast}
                      onChange={(e) =>
                        setContrast(parseInt(e.target.value, 10))
                      }
                      className="h-1.5 w-full cursor-pointer accent-brand-500"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Save Action */}
            <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-stone-200 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 transition hover:bg-stone-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={savingCrop}
                onClick={handleSave}
                className="rounded-xl bg-brand-500 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-brand-600 disabled:opacity-60"
              >
                {savingCrop ? "Saving..." : "Save changes"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Profile Photo Upload Component ---------- */

function PhotoUpload({ photo, setPhoto }) {
  const fileRef = useRef(null);

  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [rawImageSrc, setRawImageSrc] = useState("");
  const [rawMimeType, setRawMimeType] = useState("image/jpeg");

  const openModal = (dataUrl, mime = "image/jpeg") => {
    setRawImageSrc(dataUrl);
    setRawMimeType(mime);
    setModalOpen(true);
    setError("");
  };

  const handlePhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/png", "image/jpeg"].includes(file.type)) {
      setError("Please choose a PNG or JPG image.");
    } else if (file.size > 2 * 1024 * 1024) {
      setError("Image must be 2MB or smaller.");
    } else {
      setError("");
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === "string") {
          openModal(reader.result, file.type);
        }
      };
      reader.readAsDataURL(file);
    }

    e.target.value = "";
  };

  const handleEditExisting = () => {
    if (!photo) return;
    const isPng = photo.startsWith("data:image/png");
    openModal(photo, isPng ? "image/png" : "image/jpeg");
  };

  const handleSaveEdited = (finalDataUrl) => {
    setPhoto(finalDataUrl);
    setModalOpen(false);
    setError("");
  };

  const removePhoto = () => {
    setPhoto("");
    setError("");
    setModalOpen(false);
    setRawImageSrc("");
  };

  return (
    <div className="py-1">
      <div className="flex flex-wrap items-center gap-4 sm:gap-5">
        {/* Large Circular Avatar */}
        <div className="relative h-28 w-28 shrink-0 rounded-full border-2 border-brand-200 bg-brand-50/60 shadow-xs ring-4 ring-white sm:h-32 sm:w-32">
          <button
            type="button"
            onClick={photo ? handleEditExisting : () => fileRef.current?.click()}
            aria-label={photo ? "Edit profile photo" : "Upload profile photo"}
            className="flex h-full w-full items-center justify-center overflow-hidden rounded-full focus:outline-none"
          >
            {photo ? (
              <img
                src={photo}
                alt="Profile"
                className="h-full w-full object-cover"
              />
            ) : (
              <User
                size={46}
                strokeWidth={1.75}
                className="text-brand-500"
                aria-label="Default profile icon"
              />
            )}
          </button>

          {/* Upload / Replace Camera Icon Badge on Circle */}
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            aria-label="Upload photo"
            className="absolute bottom-0.5 right-0.5 flex h-9 w-9 items-center justify-center rounded-full border border-stone-200 bg-white text-brand-600 shadow-sm transition hover:border-brand-400 hover:bg-brand-50"
          >
            <Camera size={16} />
          </button>
        </div>

        {/* Icon-Only Pencil & Bin Actions */}
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            {photo && (
              <button
                type="button"
                onClick={handleEditExisting}
                aria-label="Edit photo"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-stone-200 bg-white text-slate-700 shadow-2xs transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-600"
              >
                <Pencil size={17} />
              </button>
            )}

            {photo && (
              <button
                type="button"
                onClick={removePhoto}
                aria-label="Delete photo"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-stone-200 bg-white text-slate-600 shadow-2xs transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 size={17} />
              </button>
            )}
          </div>

          <p className="text-xs text-slate-500">
            Tap the camera icon to choose a PNG or JPG photo (up to 2MB).
          </p>

          {error && (
            <p className="text-xs font-semibold text-brand-700">{error}</p>
          )}
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg"
          onChange={handlePhoto}
          className="hidden"
        />
      </div>

      <EditImageModal
        isOpen={modalOpen}
        src={rawImageSrc}
        mimeType={rawMimeType}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveEdited}
      />
    </div>
  );
}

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
  const education = (values.education || []).map((e) =>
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

  let general = "";

  if (!(values.education || []).length) {
    general = "Add at least one education entry.";
  } else if (!values.is_fresher && !(values.experience || []).length) {
    general = 'Add an experience entry or tick "I am a fresher".';
  }

  const hasError =
    Boolean(general) ||
    education.some((o) => Object.keys(o).length) ||
    experience.some((o) => Object.keys(o).length);

  return {
    education,
    experience,
    general,
    hasError,
  };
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
        <span className="mt-2 block text-xs font-semibold text-brand-700">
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

  const [toast, setToast] = useState("");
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
        const token =
          localStorage.getItem("careerFluxToken") ||
          sessionStorage.getItem("careerFluxToken") ||
          localStorage.getItem("token") ||
          sessionStorage.getItem("token");

        if (!token) {
          setFetching(false);
          return;
        }

        const response = await fetch(
          "http://localhost:5000/api/jobseeker/profile",
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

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
        setEntryErrors((prev) => ({
          ...prev,
          general: "Unable to load profile data from server.",
        }));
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
      return;
    }

    try {
      const token =
        localStorage.getItem("careerFluxToken") ||
        sessionStorage.getItem("careerFluxToken") ||
        localStorage.getItem("token") ||
        sessionStorage.getItem("token");

      const response = await fetch(
        "http://localhost:5000/api/jobseeker/profile",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(values),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to save profile");
      }

      if (data.profile) {
        setProfile((prev) => ({ ...prev, ...data.profile }));
      }

      window.dispatchEvent(new Event("careerFluxProfileUpdate"));
    } catch (err) {
      console.error("Profile save error:", err);
      setEntryErrors((prev) => ({
        ...prev,
        general: err.message || "Network error.",
      }));
    } finally {
      setSaving(false);
      setTimeout(() => setToast(""), 4000);
    }
  };

 return (
  <div className="space-y-5 font-sans">
      {toast && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/90 px-4 py-3 text-sm font-semibold text-emerald-800 shadow-2xs">
          {toast}
        </div>
      )}

      {entryErrors.general && (
        <div className="rounded-2xl border border-brand-300 bg-brand-50/90 px-4 py-3 text-sm font-semibold text-brand-800 shadow-2xs">
          {entryErrors.general}
        </div>
      )}

      {fetching ? (
        <div className="rounded-3xl border border-stone-200/90 bg-white p-8 text-center text-sm font-semibold text-slate-500 shadow-2xs">
          Loading your profile...
        </div>
      ) : (
        <ConfigForm
          key={profile._id || "profile-form"}
          title="My Profile"
          description="Keep your details up to date so employers and our AI can match you better."
          submitLabel={saving ? "Saving..." : "Save Changes"}
          submitPlacement="header"
          fields={profileFields}
          initialValues={{
            education: [emptyEducation()],
            experience: [],
            is_fresher: false,
            photo: "",
            ...profile,
          }}
          onSubmit={handleSubmit}
          before={({ values, setValue }) => (
            <PhotoUpload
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
                  I am a fresher (no work experience yet)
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
                      ? "Marked as fresher. Untick the box above to add work experience."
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