import { useRef, useState, useEffect } from "react";
import {
  User,
  Trash2,
  Pencil,
  Camera,
  RotateCcw,
  RotateCw,
  FlipHorizontal2,
  FlipVertical2,
  X,
} from "lucide-react";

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

export default function ProfilePhotoUpload({ photo, setPhoto }) {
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

