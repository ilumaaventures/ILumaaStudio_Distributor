import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Search, X } from "lucide-react";
import { ALL_COMMAND_ROUTES } from "../../config/navigation";
import { useLayoutStore } from "../../stores/useLayoutStore";

export default function CommandPaletteModal() {
  const navigate = useNavigate();
  const { commandPaletteOpen, setCommandPaletteOpen } = useLayoutStore();
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!commandPaletteOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setQuery("");
        setCommandPaletteOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [commandPaletteOpen, setCommandPaletteOpen]);

  const handleClose = () => {
    setQuery("");
    setCommandPaletteOpen(false);
  };

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ALL_COMMAND_ROUTES;
    return ALL_COMMAND_ROUTES.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.description?.toLowerCase().includes(q) ||
        item.keywords?.some((kw) => kw.includes(q)),
    );
  }, [query]);

  if (!commandPaletteOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4 bg-slate-950/60 backdrop-blur-xs">
      <div
        className="fixed inset-0"
        onClick={handleClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-100 dark:border-slate-800">
          <Search size={18} className="text-[#004AC6] shrink-0" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search distributor modules, ledger, tree, inventory..."
            className="flex-1 bg-transparent border-none text-sm font-medium text-slate-900 dark:text-white outline-none placeholder:text-slate-400"
          />
          <button
            type="button"
            onClick={handleClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-2 space-y-1">
          {matches.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              No matching portal pages for "{query}"
            </div>
          ) : (
            matches.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.to}
                  type="button"
                  onClick={() => {
                    navigate(item.to);
                    handleClose();
                  }}
                  className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-blue-50/70 dark:hover:bg-slate-800 transition text-left cursor-pointer group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 group-hover:bg-[#004AC6] group-hover:text-white text-slate-600 dark:text-slate-300 flex items-center justify-center transition shrink-0">
                      <Icon size={16} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {item.label}
                      </p>
                      {item.description && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {item.description}
                        </p>
                      )}
                    </div>
                  </div>
                  <ArrowRight
                    size={14}
                    className="text-slate-300 group-hover:text-[#004AC6] shrink-0"
                  />
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
