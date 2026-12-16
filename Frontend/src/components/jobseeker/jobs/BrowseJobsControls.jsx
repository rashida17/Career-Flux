//Created BrowseJobsControls.jsx for controlled search, mode, sorting, filters, and filter chips.
import {
  ChevronDown,
  Filter,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";

const controlCls =
  "h-10 w-full rounded-lg bg-white text-sm font-medium text-slate-800 outline-none ring-1 ring-inset ring-slate-200 transition placeholder:text-slate-400 hover:ring-slate-300 focus:ring-2 focus:ring-brand-500";

export default function BrowseJobsControls({
  query,
  onQueryChange,
  mode,
  onModeChange,
  sort,
  onSortChange,
  aiMode,
  showFilters,
  onToggleFilters,
  activeChips,
  options,
  filters,
  onFilterChange,
  onClearFilter,
  onClearAll,
}) {
  return (
    <>
      <form
        onSubmit={(e) => e.preventDefault()}
        className="mx-auto w-full max-w-xl"
      >
        <div className="flex w-full items-center gap-2 rounded-2xl border border-stone-200 bg-white p-2 shadow-sm">
          <div className="flex min-w-0 flex-1 items-center rounded-xl border border-stone-200 bg-stone-50/50 px-4 py-2.5 transition focus-within:border-brand-500 focus-within:bg-white">
            <Search
              size={16}
              className="mr-3 shrink-0 text-slate-400"
            />

            <input
              id="job-search"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Job title, skills, or company name..."
              className="w-full min-w-0 bg-transparent text-xs font-semibold text-slate-800 outline-none placeholder:text-slate-400"
            />

            {query && (
              <button
                type="button"
                onClick={() => onQueryChange("")}
                aria-label="Clear search"
                className="ml-2 shrink-0 rounded-md p-1 text-stone-400 hover:bg-stone-200 hover:text-slate-700"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <button
            type="submit"
            title="Search jobs"
            aria-label="Search jobs"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-500 text-white shadow-xs transition hover:bg-brand-600"
          >
            <Search size={16} />
          </button>
        </div>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-bold text-brand-500">
            <Filter size={14} />
            View Mode:
          </span>

          {[
            ["all", "All jobs", null],
            ["ai", "AI recommended", Sparkles],
          ].map(([key, label, Icon]) => {
            const isActive = mode === key;

            return (
              <button
                key={key}
                type="button"
                aria-pressed={isActive}
                onClick={() => onModeChange(key)}
                className={`inline-flex items-center gap-1.5 rounded-2xl border px-3.5 py-2 text-xs font-semibold transition-all ${
                  isActive
                    ? "border-brand-500 bg-brand-50 text-brand-700 shadow-xs"
                    : "border-stone-200 bg-stone-50/50 text-slate-700 hover:border-stone-300 hover:bg-white"
                }`}
              >
                {Icon && <Icon size={14} />}
                {label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <select
            value={sort}
            onChange={(e) => onSortChange(e.target.value)}
            aria-label="Sort jobs"
            className="h-9 cursor-pointer appearance-none rounded-xl border border-stone-200 bg-stone-50 px-3 pr-8 text-xs font-semibold text-stone-700 outline-none transition hover:bg-stone-100"
          >
            <option value="newest">Newest</option>
            <option value="closing">Closing soon</option>
            {aiMode && <option value="match">Best match</option>}
          </select>

          <button
            type="button"
            onClick={onToggleFilters}
            aria-expanded={showFilters}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-2xl border border-stone-200 bg-stone-50/50 px-3.5 text-xs font-semibold text-slate-700 transition hover:border-stone-300 hover:bg-white"
          >
            <SlidersHorizontal size={14} />
            Filters
            {activeChips.length > 0 && (
              <span className="rounded-full bg-brand-500 px-1.5 text-[10px] font-bold text-white">
                {activeChips.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {showFilters && (
        <div className="grid max-w-5xl grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-3">
          {[
            [
              "location",
              "Location",
              [
                ["", "All locations"],
                ...options.locations.map((l) => [l, l]),
              ],
            ],
            [
              "experience",
              "Experience",
              [
                ["", "Any experience"],
                ["entry", "Entry level (0-1 yr)"],
                ["mid", "Mid level (1-3 yrs)"],
                ["senior", "Senior (3+ yrs)"],
              ],
            ],
            [
              "industry",
              "Industry",
              [
                ["", "All industries"],
                ...options.industries.map((i) => [i, i]),
              ],
            ],
          ].map(([key, label, opts]) => (
            <div key={key} className="relative">
              <label htmlFor={`f-${key}`} className="sr-only">
                {label}
              </label>

              <select
                id={`f-${key}`}
                value={filters[key]}
                onChange={(e) => onFilterChange(key, e.target.value)}
                className={`${controlCls} cursor-pointer appearance-none pl-3 pr-9`}
              >
                {opts.map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>

              <ChevronDown
                size={16}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
            </div>
          ))}
        </div>
      )}

      {activeChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => onClearFilter(chip.key)}
              className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700"
            >
              {chip.label}
              <X size={12} />
            </button>
          ))}

          <button
            type="button"
            onClick={onClearAll}
            className="text-xs font-semibold text-slate-500 hover:text-brand-600"
          >
            Clear all
          </button>
        </div>
      )}
    </>
  );
}
