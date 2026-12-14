import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Boxes,
  Clock,
  CornerDownLeft,
  ExternalLink,
  Headset,
  Moon,
  Search,
  Share2,
  ShoppingCart,
  Sun,
  UserPlus,
  X,
  type LucideIcon,
} from "lucide-react";

import { ALL_COMMAND_ROUTES } from "../../config/navigation";
import { useTheme } from "../../context/ThemeContext";
import { useLayoutStore } from "../../stores/useLayoutStore";
import {
  useInventoryQuery,
  useOrdersQuery,
} from "../../hooks/queries/useDistributorQueries";

const RECENT_STORAGE_KEY = "ilumaa_distributor_recent_search_v1";

type SearchCategory = "Modules" | "SKUs & Orders" | "Quick Actions";

interface SearchEntry {
  id: string;
  label: string;
  description: string;
  section: string;
  category: SearchCategory;
  icon: LucideIcon;
  path?: string;
  external?: boolean;
  keywords?: string[];
  isRecent?: boolean;
  action?: () => void;
}

export default function TopbarSearch() {
  const navigate = useNavigate();
  const { isDarkMode, toggleTheme } = useTheme();
  const { setSupportModalOpen } = useLayoutStore();
  const { data: inventory = [] } = useInventoryQuery();
  const { data: orders = [] } = useOrdersQuery();

  const [open, setOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState<"All" | SearchCategory>("All");
  const [activeIndex, setActiveIndex] = useState(0);
  const [recentIds, setRecentIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(RECENT_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const mobileInputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const searchableItems = useMemo<SearchEntry[]>(() => {
    const routeItems: SearchEntry[] = [
      ...ALL_COMMAND_ROUTES.map((r) => ({
        id: `route-${r.to}`,
        label: r.label,
        description: r.description || r.to,
        section: "Portal",
        category: "Modules" as const,
        icon: r.icon,
        path: r.to,
        keywords: r.keywords,
      })),
      {
        id: "route-/referrals",
        label: "Partner Referrals & Invites",
        description: "Sponsor onboarding links, bonuses & pending invites",
        section: "My Network",
        category: "Modules",
        icon: Share2,
        path: "/referrals",
        keywords: ["referral", "invite", "join", "sponsor"],
      },
      {
        id: "route-/join",
        label: "Distributor Onboarding Flow (/join)",
        description: "Referral & direct KYC onboarding wizard",
        section: "Onboarding",
        category: "Modules",
        icon: UserPlus,
        path: "/join",
        keywords: ["join", "kyc", "onboard", "register"],
      },
    ];

    const skuItems: SearchEntry[] = inventory.map((item) => ({
      id: `sku-${item.id}`,
      label: `${item.name} (${item.sku})`,
      description: `${item.warehouse} · ${item.inStock} units · Studio Referral Link`,
      section: item.status,
      category: "SKUs & Orders",
      icon: Boxes,
      path: `/inventory/${item.id}`,
      keywords: [item.sku, item.category, item.warehouse, "studio.localhost"],
    }));

    const orderItems: SearchEntry[] = orders.slice(0, 10).map((ord) => ({
      id: `ord-${ord.id}`,
      label: `${ord.orderNumber} — ${ord.retailer}`,
      description: `${ord.city}, ${ord.state} · ₹${ord.totalAmount.toLocaleString("en-IN")} · ${ord.status}`,
      section: "Order",
      category: "SKUs & Orders",
      icon: ShoppingCart,
      path: "/orders",
      keywords: [ord.orderNumber, ord.retailer, ord.city, ord.status],
    }));

    const quickActions: SearchEntry[] = [
      {
        id: "dist-act-theme",
        label: isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode",
        description: "Toggle portal color scheme",
        section: "Quick Actions",
        category: "Quick Actions",
        icon: isDarkMode ? Sun : Moon,
        keywords: ["theme", "dark", "light"],
        action: () => toggleTheme(),
      },
      {
        id: "dist-act-support",
        label: "Open Help & Support Desk",
        description: "Raise a logistics, payout or KYC ticket",
        section: "Quick Actions",
        category: "Quick Actions",
        icon: Headset,
        keywords: ["help", "support", "ticket"],
        action: () => setSupportModalOpen(true),
      },
      {
        id: "dist-act-studio",
        label: "Manage Studio Referral URLs",
        description: "Copy & inspect studio.localhost links for every SKU",
        section: "Quick Actions",
        category: "Quick Actions",
        icon: ExternalLink,
        path: "/lock-inventory",
        keywords: ["studio.localhost", "url", "referral link"],
      },
    ];

    return [...routeItems, ...quickActions, ...skuItems, ...orderItems];
  }, [inventory, orders, isDarkMode, toggleTheme, setSupportModalOpen]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();

    if (!q) {
      if (scope === "SKUs & Orders") {
        return searchableItems
          .filter((i) => i.category === "SKUs & Orders")
          .slice(0, 12);
      }
      if (scope === "Quick Actions") {
        return searchableItems.filter((i) => i.category === "Quick Actions");
      }
      const basePool =
        scope === "Modules"
          ? searchableItems.filter((i) => i.category === "Modules")
          : searchableItems.filter(
              (i) => i.category === "Modules" || i.category === "Quick Actions",
            );

      if (scope === "All" && recentIds.length > 0) {
        const recentSet = new Set(recentIds);
        const recents = recentIds
          .map((id) => searchableItems.find((i) => i.id === id))
          .filter((x): x is SearchEntry => Boolean(x))
          .map((item) => ({ ...item, isRecent: true }));
        const rest = basePool.filter((i) => !recentSet.has(i.id));
        return [...recents, ...rest].slice(0, 12);
      }
      return basePool.slice(0, 12);
    }

    const pool =
      scope === "All"
        ? searchableItems
        : searchableItems.filter((item) => item.category === scope);

    return pool
      .filter((item) => {
        const haystack = [
          item.label,
          item.description,
          item.section,
          item.path || "",
          ...(item.keywords || []),
        ]
          .join(" ")
          .toLowerCase();
        return haystack.includes(q);
      })
      .slice(0, 15);
  }, [query, scope, searchableItems, recentIds]);

  const safeActiveIndex =
    filteredItems.length === 0
      ? 0
      : Math.min(activeIndex, filteredItems.length - 1);

  const recordRecent = useCallback((id: string) => {
    setRecentIds((prev) => {
      const next = [id, ...prev.filter((x) => x !== id)].slice(0, 5);
      try {
        localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const executeItem = useCallback(
    (item?: SearchEntry) => {
      if (!item) return;
      recordRecent(item.id);
      setOpen(false);
      setMobileOpen(false);
      setQuery("");
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      if (item.action) {
        item.action();
      } else if (item.path) {
        navigate(item.path);
      }
    },
    [navigate, recordRecent],
  );

  // Global Ctrl+K / Cmd+K & outside click handler
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (window.innerWidth < 768) {
          setMobileOpen(true);
        } else {
          setOpen(true);
          setTimeout(() => inputRef.current?.focus(), 10);
        }
      }
    };
    const onMouseDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onMouseDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onMouseDown);
    };
  }, []);

  // Lock body scroll & focus on mobile modal open
  useEffect(() => {
    if (!mobileOpen) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = setTimeout(() => mobileInputRef.current?.focus(), 30);
    return () => {
      clearTimeout(t);
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open && !mobileOpen && (e.key === "ArrowDown" || e.key === "Enter")) {
      setOpen(true);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) =>
        filteredItems.length === 0 ? 0 : (prev + 1) % filteredItems.length,
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        filteredItems.length === 0
          ? 0
          : (prev - 1 + filteredItems.length) % filteredItems.length,
      );
    } else if (e.key === "Enter" && filteredItems[safeActiveIndex]) {
      e.preventDefault();
      executeItem(filteredItems[safeActiveIndex]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
      setMobileOpen(false);
      inputRef.current?.blur();
    }
  };

  useEffect(() => {
    const activeEl = listRef.current?.querySelector(
      `[data-dist-search-index="${safeActiveIndex}"]`,
    );
    activeEl?.scrollIntoView({ block: "nearest" });
  }, [safeActiveIndex]);

  const clearRecents = () => {
    setRecentIds([]);
    try {
      localStorage.removeItem(RECENT_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  return (
    <>
      {/* Desktop Inline Command Search Bar (md+) */}
      <div
        ref={containerRef}
        className="hidden md:block relative w-full max-w-md mx-2"
      >
        <div
          className={`flex items-center gap-2.5 h-10 rounded-xl border px-3 transition-all ${
            open
              ? "bg-white dark:bg-slate-800 border-blue-500 ring-4 ring-blue-500/15 shadow-sm"
              : "bg-slate-50/90 dark:bg-slate-800/80 border-slate-200/90 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"
          }`}
        >
          <Search
            size={15}
            className={`shrink-0 transition-colors ${
              open ? "text-blue-600 dark:text-blue-400" : "text-slate-400"
            }`}
          />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
              if (!open) setOpen(true);
            }}
            onKeyDown={handleInputKeyDown}
            placeholder="Search modules, SKUs, orders, Studio URLs..."
            aria-label="Global distributor command search"
            aria-expanded={open}
            className="flex-1 min-w-0 bg-transparent text-xs font-medium text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none"
          />

          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setActiveIndex(0);
                inputRef.current?.focus();
              }}
              className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer shrink-0"
              title="Clear search"
            >
              <X size={13} />
            </button>
          ) : (
            <kbd className="hidden lg:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[10px] font-bold text-slate-400 shadow-2xs shrink-0">
              Ctrl K
            </kbd>
          )}
        </div>

        {/* Desktop Floating Command Palette Popover */}
        {open && (
          <div className="absolute left-0 right-0 top-full mt-2 z-50 w-full min-w-[360px] lg:min-w-[460px] rounded-2xl border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl shadow-slate-900/20 dark:shadow-black/60 overflow-hidden">
            <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/70 overflow-x-auto">
              <div className="flex items-center gap-1">
                {(["All", "Modules", "SKUs & Orders", "Quick Actions"] as const).map(
                  (tab) => (
                    <button
                      key={tab}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        setScope(tab);
                        setActiveIndex(0);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                        scope === tab
                          ? "bg-slate-900 dark:bg-blue-600 text-white"
                          : "text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700"
                      }`}
                    >
                      {tab}
                    </button>
                  ),
                )}
              </div>
              {recentIds.length > 0 && !query && (
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={clearRecents}
                  className="text-[10px] font-bold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 shrink-0 cursor-pointer"
                >
                  Clear recent
                </button>
              )}
            </div>

            <div ref={listRef} className="max-h-80 overflow-y-auto p-1.5 space-y-0.5">
              {filteredItems.length === 0 ? (
                <div className="py-10 px-4 text-center space-y-1">
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    No matches for "{query}"
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Try SKU codes (ILM-LUM-001), order numbers, network tree, or wallet.
                  </p>
                </div>
              ) : (
                filteredItems.map((item, idx) => {
                  const Icon = item.icon;
                  const isActive = idx === safeActiveIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-dist-search-index={idx}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => executeItem(item)}
                      className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-left transition-colors cursor-pointer ${
                        isActive
                          ? "bg-blue-50/90 dark:bg-blue-950/50 text-slate-900 dark:text-white ring-1 ring-blue-200/80 dark:ring-blue-800/60"
                          : "hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-200"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                            isActive
                              ? "bg-[#004AC6] text-white"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                          }`}
                        >
                          <Icon size={15} />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-extrabold truncate">
                              {item.label}
                            </span>
                            {item.isRecent && (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[9px] font-bold text-slate-500">
                                <Clock size={9} /> Recent
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {item.description}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="hidden sm:inline-block px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-slate-500 dark:text-slate-400">
                          {item.section}
                        </span>
                        {item.external ? (
                          <ExternalLink size={12} className="text-slate-400" />
                        ) : (
                          <ArrowRight
                            size={13}
                            className={
                              isActive
                                ? "text-[#004AC6] dark:text-blue-400"
                                : "text-slate-300 dark:text-slate-600"
                            }
                          />
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            <div className="px-3 py-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/80 flex items-center justify-between text-[10px] font-semibold text-slate-400">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <kbd className="px-1 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-300">
                    ↑↓
                  </kbd>
                  Navigate
                </span>
                <span className="inline-flex items-center gap-1">
                  <kbd className="px-1 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-300">
                    <CornerDownLeft size={9} />
                  </kbd>
                  Open
                </span>
                <span className="inline-flex items-center gap-1">
                  <kbd className="px-1 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-300">
                    Esc
                  </kbd>
                  Close
                </span>
              </div>
              <span>{filteredItems.length} results</span>
            </div>
          </div>
        )}
      </div>

      {/* Mobile Compact Search Trigger + Full-Screen Overlay Sheet (< md) */}
      <div className="md:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open distributor global search"
          title="Search portal, SKUs & orders"
          className="h-9 w-9 grid place-items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-[#004AC6] shadow-2xs cursor-pointer"
        >
          <Search size={17} />
        </button>

        {mobileOpen && (
          <div className="fixed inset-0 z-50 bg-white dark:bg-slate-950 flex flex-col">
            <div className="flex items-center gap-2 px-3 py-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="flex-1 flex items-center gap-2 h-10 rounded-xl border border-blue-500 ring-4 ring-blue-500/15 bg-slate-50 dark:bg-slate-800 px-3">
                <Search size={15} className="text-blue-600 dark:text-blue-400 shrink-0" />
                <input
                  ref={mobileInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActiveIndex(0);
                  }}
                  onKeyDown={handleInputKeyDown}
                  placeholder="Search SKUs, orders, network, wallet..."
                  className="flex-1 min-w-0 bg-transparent text-xs font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      mobileInputRef.current?.focus();
                    }}
                    className="p-1 rounded-md text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setQuery("");
                }}
                className="px-2.5 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
              >
                Cancel
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/70">
              <div className="flex items-center gap-1 overflow-x-auto">
                {(["All", "Modules", "SKUs & Orders", "Quick Actions"] as const).map(
                  (tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => {
                        setScope(tab);
                        setActiveIndex(0);
                      }}
                      className={`px-3 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap cursor-pointer ${
                        scope === tab
                          ? "bg-slate-900 dark:bg-blue-600 text-white"
                          : "text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      {tab}
                    </button>
                  ),
                )}
              </div>
              {recentIds.length > 0 && !query && (
                <button
                  type="button"
                  onClick={clearRecents}
                  className="text-[10px] font-bold text-slate-400 hover:text-slate-600 shrink-0 cursor-pointer"
                >
                  Clear recent
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {filteredItems.length === 0 ? (
                <div className="py-12 px-4 text-center space-y-1">
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                    No matches for "{query}"
                  </p>
                  <p className="text-xs text-slate-400">
                    Try SKU codes, order numbers, network tree, or wallet.
                  </p>
                </div>
              ) : (
                filteredItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => executeItem(item)}
                      className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-900 active:bg-blue-50 text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0">
                          <Icon size={16} />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                              {item.label}
                            </span>
                            {item.isRecent && (
                              <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[9px] font-bold text-slate-500">
                                Recent
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {item.description}
                          </p>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-slate-500 shrink-0">
                        {item.section}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
