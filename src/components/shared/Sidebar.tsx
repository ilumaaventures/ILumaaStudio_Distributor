import { useState, useMemo } from "react";
import { NavLink, useNavigate, Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  LogOut,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
} from "lucide-react";
import toast from "react-hot-toast";

import { useAppDispatch, useAppSelector } from "../../redux/store";
import { logoutUser } from "../../redux/authActions";
import { useLayoutStore } from "../../stores/useLayoutStore";
import { DISTRIBUTOR_NAV_GROUPS } from "../../config/navigation";
import { BASE_URL } from "../../api/baseApi";
import iconImg from "../../assets/images/icon.png";

export default function Sidebar() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const { user } = useAppSelector((state) => state.auth);
  const {
    isCollapsed,
    toggleCollapsed,
    mobileOpen,
    setMobileOpen,
    expandedGroups,
    toggleGroup,
  } = useLayoutStore();

  const displayName =
    user?.distributorProfile?.warehouseName ||
    user?.businessProfile?.trade_name ||
    user?.businessProfile?.businessName ||
    user?.name ||
    user?.email?.split("@")[0] ||
    "ILUMAA Hub";

  const rankLabel =
    user?.rank || user?.distributorProfile?.tier || "Distributor Partner";

  const initials = displayName
    .split(" ")
    .map((word: string) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);

  const avatarUrl = useMemo(() => {
    const rawAvatar = user?.avatar;
    if (!rawAvatar || typeof rawAvatar !== "string") return null;
    const clean = rawAvatar.trim().replace(/\\/g, "/");
    if (!clean) return null;
    if (clean.startsWith("http") || clean.startsWith("data:")) return clean;
    const base = BASE_URL
      ? BASE_URL.endsWith("/")
        ? BASE_URL.slice(0, -1)
        : BASE_URL
      : "";
    const relative = clean.startsWith("/") ? clean : `/${clean}`;
    return base ? `${base}${relative}` : relative;
  }, [user?.avatar]);

  const handleLogout = async () => {
    try {
      await dispatch(logoutUser());
      toast.success("Logged out successfully");
      navigate("/login");
    } catch {
      toast.error("Unable to log out. Please try again.");
    }
  };

  const isDashboardActive =
    location.pathname === "/dashboard" || location.pathname === "/";

  const secondaryGroups = DISTRIBUTOR_NAV_GROUPS.filter(
    (g) => g.title !== "WORKSPACE",
  );

  return (
    <>
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-xs lg:hidden"
          aria-hidden="true"
        />
      )}

      <aside
        className={`
          fixed lg:sticky top-0 left-0 z-50
          flex h-screen flex-col select-none
          bg-white dark:bg-slate-950
          border-r border-slate-200/80 dark:border-slate-800
          transition-all duration-300 ease-in-out shrink-0
          ${isCollapsed ? "lg:w-20" : "lg:w-[272px]"}
          ${
            mobileOpen
              ? "translate-x-0 w-[272px] shadow-2xl"
              : "-translate-x-full lg:translate-x-0"
          }
        `}
      >
        {/* Brand Header */}
        <div className="h-16 shrink-0 px-4 flex items-center justify-between border-b border-slate-100 dark:border-slate-800">
          {!isCollapsed ? (
            <Link
              to="/dashboard"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-3 min-w-0 group"
            >
              <div className="relative w-9 h-9 shrink-0 rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-100 dark:border-blue-900/60 flex items-center justify-center shadow-2xs">
                <img
                  src={iconImg}
                  alt="ILUMAA"
                  className="w-6 h-6 object-contain group-hover:scale-105 transition-transform"
                />
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 rounded-full ring-2 ring-white dark:ring-slate-950" />
              </div>

              <div className="min-w-0">
                <h2 className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white truncate">
                  {displayName}
                </h2>
                <p className="text-[10px] font-bold tracking-wider uppercase text-[#004AC6] dark:text-blue-400 truncate">
                  {rankLabel}
                </p>
              </div>
            </Link>
          ) : (
            <Link
              to="/dashboard"
              title={displayName}
              className="mx-auto w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-100 dark:border-blue-900/60 flex items-center justify-center"
            >
              <img
                src={iconImg}
                alt="ILUMAA"
                className="w-6 h-6 object-contain"
              />
            </Link>
          )}

          <button
            type="button"
            onClick={toggleCollapsed}
            className="hidden lg:flex items-center justify-center w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-white transition-colors cursor-pointer shrink-0"
            title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {isCollapsed ? (
              <ChevronRight size={15} />
            ) : (
              <ChevronLeft size={15} />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 text-slate-400 hover:bg-slate-100 rounded-lg cursor-pointer"
          >
            <X size={19} />
          </button>
        </div>

        {/* Standalone Dashboard CTA */}
        <div className="px-3 pt-3 pb-1 shrink-0">
          <NavLink
            to="/dashboard"
            end
            onClick={() => setMobileOpen(false)}
            title={isCollapsed ? "Dashboard" : undefined}
            className={`flex items-center ${
              isCollapsed ? "justify-center px-2" : "justify-between px-3"
            } py-2.5 rounded-xl font-bold text-xs transition-all duration-150 group ${
              isDashboardActive
                ? "bg-[#004AC6] text-white shadow-md shadow-blue-600/20"
                : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <LayoutDashboard size={17} className="shrink-0" />
              {!isCollapsed && <span className="truncate">Dashboard</span>}
            </div>
          </NavLink>
        </div>

        {/* Scrollable Navigation Groups */}
        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
          {secondaryGroups.map((group) => {
            const isOpen = expandedGroups.includes(group.title);
            return (
              <div key={group.title} className="space-y-1">
                {!isCollapsed ? (
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.title)}
                    className="w-full flex items-center justify-between px-2.5 py-1 rounded-md text-[10px] font-extrabold tracking-wider text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 uppercase cursor-pointer transition-colors"
                  >
                    <span>{group.title}</span>
                    <ChevronDown
                      size={13}
                      className={`transition-transform duration-150 ${
                        isOpen ? "" : "-rotate-90"
                      }`}
                    />
                  </button>
                ) : (
                  <div className="h-px bg-slate-100 dark:bg-slate-800 mx-2 my-2" />
                )}

                {(isCollapsed || isOpen) && (
                  <div className="space-y-1">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      return (
                        <NavLink
                          key={item.to}
                          to={item.to}
                          onClick={() => setMobileOpen(false)}
                          title={isCollapsed ? item.label : undefined}
                          className={({ isActive }) => `
                            flex items-center gap-3 min-h-[38px] px-3 rounded-xl text-xs font-semibold transition-all duration-150
                            ${
                              isActive
                                ? "bg-[#004AC6] text-white shadow-sm shadow-blue-600/20"
                                : "text-slate-600 dark:text-slate-400 hover:bg-slate-100/90 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white"
                            }
                            ${isCollapsed ? "justify-center px-0" : ""}
                          `}
                        >
                          {({ isActive }) => (
                            <>
                              <Icon
                                size={17}
                                strokeWidth={1.9}
                                className="shrink-0"
                              />
                              {!isCollapsed && (
                                <>
                                  <span className="flex-1 truncate">
                                    {item.label}
                                  </span>
                                  {item.badge && (
                                    <span
                                      className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${
                                        isActive
                                          ? "bg-white/20 text-white"
                                          : "bg-blue-50 dark:bg-blue-950/60 text-[#004AC6] dark:text-blue-400 border border-blue-100 dark:border-blue-800"
                                      }`}
                                    >
                                      {item.badge}
                                    </span>
                                  )}
                                </>
                              )}
                            </>
                          )}
                        </NavLink>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Bottom Profile & Logout Bar */}
        <div className="shrink-0 p-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <div
            className={`flex items-center gap-2 p-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 ${
              isCollapsed ? "flex-col justify-center" : ""
            }`}
          >
            <Link
              to="/profile"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2.5 flex-1 min-w-0 group"
              title="View Profile & Warehouse"
            >
              <div className="relative shrink-0">
                {avatarUrl && failedAvatarUrl !== avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={user?.name || "User"}
                    className="w-8 h-8 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shadow-2xs"
                    onError={() => setFailedAvatarUrl(avatarUrl)}
                  />
                ) : (
                  <div className="w-8 h-8 rounded-lg bg-[#004AC6] flex items-center justify-center text-white text-xs font-bold shadow-2xs">
                    {initials}
                  </div>
                )}
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white dark:border-slate-900 bg-emerald-500" />
              </div>

              {!isCollapsed && (
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-slate-800 dark:text-white truncate group-hover:text-[#004AC6] transition-colors">
                    {user?.name || displayName}
                  </p>
                  <p className="text-[10px] text-slate-400 truncate">
                    {user?.distributorId || "DIST-001"}
                  </p>
                </div>
              )}
            </Link>

            <button
              onClick={handleLogout}
              type="button"
              className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer shrink-0"
              title="Sign Out"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
