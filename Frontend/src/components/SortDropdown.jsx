import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

export default function SortDropdown({ options, value, onChange }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const buttonRef = useRef(null);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="relative ml-auto flex items-center gap-3">
      <span className="hidden text-sm text-stone-500 sm:inline">
        Sort by:
      </span>

      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((isOpen) => !isOpen)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="flex h-10 min-w-[10.5rem] items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white px-4 text-sm font-medium text-stone-900"
      >
        <span>{value}</span>
        <ChevronDown
          className={`h-4 w-4 text-stone-500 transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          className="absolute right-0 top-full z-30 mt-2 w-56 rounded-2xl border border-stone-200 bg-white p-2 shadow-lg"
        >
          {options.map((option) => {
            const selected = option === value;

            return (
              <li key={option} role="option" aria-selected={selected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(option);
                    setOpen(false);
                    buttonRef.current?.focus();
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-4 py-2.5 text-left text-sm ${
                    selected
                      ? "bg-stone-100 font-bold text-brand-700"
                      : "font-medium text-stone-700 hover:bg-stone-50"
                  }`}
                >
                  {option}
                  {selected && (
                    <Check className="h-4 w-4 text-brand-600" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
