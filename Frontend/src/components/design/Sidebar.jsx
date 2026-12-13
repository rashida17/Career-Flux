import { useEffect } from "react";
import { X } from "lucide-react";

export default function Sidebar({
  navigationItems = [],
  activeTab,
  onNavigate,
  workspaceLabel = "Workspace",
  menuTitle,
  isOpen = false,
  onClose,
  className = "",
}) {
  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose?.();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  function handleSelect(label) {
    onNavigate?.(label);
    onClose?.();
  }

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <button
          type="button"
          onClick={() => onClose?.()}
          className="fixed inset-0 z-30 bg-slate-900/30 lg:hidden"
          aria-label="Close sidebar"
        />
      )}

      <aside
        className={`fixed bottom-4 left-4 top-24 z-40 h-[calc(100vh-7rem)] w-64 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-stone-200 bg-brand-500 shadow-floating transition-transform duration-300 lg:sticky lg:bottom-auto lg:left-auto lg:top-24 lg:z-10 lg:w-64 lg:max-w-none lg:shrink-0 lg:translate-x-0 lg:shadow-soft ${
          isOpen ? "translate-x-0" : "-translate-x-[120%]"
        } ${className}`}
      >
        <button
          type="button"
          onClick={() => onClose?.()}
          aria-label="Close menu"
          className="absolute right-3 top-3 z-10 rounded-lg p-2 text-white transition hover:bg-white/10 lg:hidden"
        >
          <X size={20} />
        </button>

        {/* Scrollbar track */}
        <div className="custom-sidebar-scrollbar h-full overflow-y-auto bg-brand-500 p-4">
          <p className="mb-3 mt-6 px-2 text-[11px] font-bold uppercase tracking-wider text-white/80">
            {menuTitle || workspaceLabel}
          </p>

          <nav className="space-y-1">
            {navigationItems.map(({ label, icon: Icon }) => {
              const isActive = activeTab === label;

              return (
                <button
                  type="button"
                  key={label}
                  onClick={() => handleSelect(label)}
                  className={`group relative flex w-full items-center gap-3 
                    rounded-xl border border-l-4 px-3 py-3 text-left text-sm transition duration-200 ${
                      isActive
                        ? "border-white/20 border-l-white bg-white/15 font-semibold text-white"
                        : "border-transparent border-l-transparent font-medium text-white/90 hover:border-white/20 hover:border-l-white hover:bg-white/10 hover:text-white"
                    }`}
                >
                  <Icon size={18} />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </aside>
    </>
  );
}