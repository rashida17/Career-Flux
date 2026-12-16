import { Search, X } from "lucide-react";

export default function SearchBar({
  value,
  onChange,
  placeholder,
  onSubmit,
}) {
  const handleSubmit = (event) => {
    event.preventDefault();
    onSubmit?.(event);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto w-full max-w-xl"
    >
      <div className="flex w-full items-center gap-2 rounded-2xl border border-stone-200 bg-white p-2 shadow-sm">
        <div className="flex min-w-0 flex-1 items-center rounded-xl border border-stone-200 bg-stone-50/50 px-4 py-2.5">
          <Search
            size={16}
            className="mr-3 shrink-0 text-slate-400"
          />

          <input
            type="text"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder={placeholder}
            className="w-full min-w-0 bg-transparent text-xs font-semibold text-slate-800 outline-none placeholder:text-slate-400"
          />

          {value && (
            <button
              type="button"
              onClick={() => onChange("")}
              aria-label="Clear search"
              className="ml-2 rounded-md p-1 text-stone-400 hover:bg-stone-200"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <button
          type="submit"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-500 text-white hover:bg-brand-600"
        >
          <Search size={18} />
        </button>
      </div>
    </form>
  );
}
