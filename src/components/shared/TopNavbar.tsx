import React, { useState, useRef, useEffect, useMemo } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Menu,
  Sun,
  Moon,
  Bell,
  User,
  LogOut,
  ShoppingBag,
  Boxes,
  Wallet,
  ChevronDown,
  ChevronRight,
  Headset,
  CheckCheck,
  Volume2,
  VolumeX,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Truck,
  Network,
  ShoppingCart,
  Sparkles,
  ShieldCheck,
} from "lucide-react";
import toast from "react-hot-toast";

import { useAppDispatch, useAppSelector } from "../../redux/store";
import { logoutUser } from "../../redux/authActions";
import { useTheme } from "../../context/ThemeContext";
import { useLayoutStore } from "../../stores/useLayoutStore";
import { useNotificationStore } from "../../stores/useNotificationStore";
import { useWorkspaceStore } from "../../stores/useWorkspaceStore";
import { useLockStockStore } from "../../stores/useLockStockStore";
import { BASE_URL } from "../../api/baseApi";
import TopbarSearch from "./TopbarSearch";

const SEGMENT_LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  "network-tree": "Network Tree",
  referrals: "Referrals",
  team: "Team Members",
  orders: "Orders & Sales",
  inventory: "Inventory",
  shipments: "Shipments",
  wallet: "Wallet & Earnings",
  transactions: "Transactions",
  statements: "Statements",
  "mlm-performance": "MLM Performance",
  "ranks-rewards": "Ranks & Rewards",
  reports: "Reports",
  kyc: "KYC Verification",
  support: "Support Tickets",
  settings: "Settings",
  "recycle-bin": "Recycle Bin",
  profile: "My Profile & Warehouse",
};

export default function TopNavbar() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { isDarkMode, toggleTheme } = useTheme();
  const { user } = useAppSelector((state) => state.auth);

  const { setMobileOpen, setSupportModalOpen } = useLayoutStore();
  const {
    notifications,
    isMuted,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    removeNotification,
    resetNotifications,
    toggleMute,
  } = useNotificationStore();
  const { settings } = useWorkspaceStore();
  const {
    items: lockedItems,
    drawerOpen: lockDrawerOpen,
    setDrawerOpen: setLockDrawerOpen,
  } = useLockStockStore();

  const lockedTotalUnits = useMemo(
    () => lockedItems.reduce((sum, item) => sum + item.lockedQty, 0),
    [lockedItems],
  );

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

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

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  );

  // Outside click handler
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
      if (
        notifRef.current &&
        !notifRef.current.contains(event.target as Node)
      ) {
        setNotificationsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const authUserId = user?._id || user?.id;

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token && authUserId) {
      fetchNotifications(String(authUserId));
    }
  }, [authUserId, fetchNotifications]);

  const handleLogout = async () => {
    setDropdownOpen(false);
    resetNotifications();
    await dispatch(logoutUser());
    toast.success("Logged out successfully");
    navigate("/login");
  };

  const displayName =
    user?.distributorProfile?.warehouseName ||
    settings.warehouseName ||
    user?.name ||
    "ILUMAA Distributor";
  const userInitial = (user?.name || displayName).charAt(0).toUpperCase();
  const pathSegments = location.pathname.split("/").filter(Boolean);

  const renderNotifIcon = (type: string) => {
    switch (type) {
      case "onboarding":
        return <Sparkles size={14} className="text-[#004AC6]" />;
      case "kyc":
        return <ShieldCheck size={14} className="text-amber-600" />;
      case "order":
        return <ShoppingBag size={14} className="text-[#004AC6]" />;
      case "inventory":
        return <AlertTriangle size={14} className="text-amber-600" />;
      case "shipment":
        return <Truck size={14} className="text-teal-600" />;
      case "wallet":
      case "payment":
        return <Wallet size={14} className="text-emerald-600" />;
      case "network":
        return <Network size={14} className="text-purple-600" />;
      case "support":
        return <Headset size={14} className="text-indigo-600" />;
      case "alert":
        return <AlertTriangle size={14} className="text-rose-600" />;
      default:
        return <Bell size={14} className="text-slate-500" />;
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between gap-3 border-b border-slate-200/80 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-4 sm:px-6 shadow-2xs shrink-0">
      {/* Left: Mobile Trigger + Breadcrumbs */}
      <div className="flex items-center gap-3 min-w-0">
        <Link to="/dashboard" className="sm:hidden flex flex-col min-w-0">
          <span className="font-black text-slate-900 dark:text-white text-sm leading-tight truncate">
            ILUMAA
            <span className="text-[#004AC6] dark:text-blue-400">Dist</span>
          </span>
        </Link>

        <nav className="hidden sm:flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 min-w-0">
          <Link
            to="/dashboard"
            className="hover:text-[#004AC6] dark:hover:text-blue-400 transition-colors"
          >
            Dashboard
          </Link>
          {pathSegments.map((segment, index) => {
            const url = `/${pathSegments.slice(0, index + 1).join("/")}`;
            const isLast = index === pathSegments.length - 1;
            const label =
              SEGMENT_LABELS[segment] ||
              segment.charAt(0).toUpperCase() + segment.slice(1);
            return (
              <React.Fragment key={url}>
                <ChevronRight size={13} className="text-slate-300 shrink-0" />
                {isLast ? (
                  <span className="text-slate-900 dark:text-white font-bold truncate max-w-45">
                    {label}
                  </span>
                ) : (
                  <Link
                    to={url}
                    className="hover:text-[#004AC6] transition-colors truncate"
                  >
                    {label}
                  </Link>
                )}
              </React.Fragment>
            );
          })}
        </nav>
      </div>

      {/* Center / Responsive Unified Command Search (Inline Desktop + Sheet Trigger Mobile) */}
      <div className="flex-1 flex items-center justify-end md:justify-center min-w-0">
        <TopbarSearch />
      </div>

      {/* Right Action Bar */}
      <div className="flex items-center gap-2 shrink-0">
        {lockedItems.length > 0 && (
          <button
            type="button"
            onClick={() => setLockDrawerOpen(true)}
            className={`relative flex h-9 w-9 grid place-items-center rounded-xl border transition cursor-pointer shadow-2xs ${
              lockDrawerOpen
                ? "border-blue-500/50 bg-blue-50 text-[#004AC6]"
                : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 hover:text-[#004AC6]"
            }`}
            title={`Locked Stock Cart (${lockedTotalUnits} units)`}
            aria-label="Open Locked Stock Cart"
          >
            <ShoppingCart size={17} />
            <span className="absolute -top-1 -right-1 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-[#004AC6] text-[10px] font-black text-white shadow-xs">
              {lockedTotalUnits > 99 ? "99+" : lockedTotalUnits}
            </span>
          </button>
        )}
        {/* Support Desk Button */}
        <button
          type="button"
          onClick={() => setSupportModalOpen(true)}
          className="hidden lg:flex h-9 w-9 justify-center place-items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 hover:text-[#004AC6] transition cursor-pointer shadow-2xs"
          title="Distributor Help & Support Desk"
        >
          <Headset size={17} />
        </button>

        {/* Notifications Popover */}
        <div className="relative hidden lg:flex" ref={notifRef}>
          <button
            onClick={() => setNotificationsOpen(!notificationsOpen)}
            type="button"
            className={`relative h-9 w-9 grid place-items-center rounded-xl border transition cursor-pointer shadow-2xs ${
              notificationsOpen
                ? "border-blue-500/50 bg-blue-50 text-[#004AC6]"
                : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 hover:text-[#004AC6]"
            }`}
            title="Notifications"
          >
            <Bell size={17} />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-rose-600 text-[10px] font-black text-white shadow-xs">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>

          {notificationsOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden z-50">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                    Notifications
                  </span>
                  {unreadCount > 0 && (
                    <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-rose-50 text-rose-600 border border-rose-200">
                      {unreadCount} new
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={toggleMute}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:text-[#004AC6] cursor-pointer"
                    title={isMuted ? "Unmute alerts" : "Mute alerts"}
                  >
                    {isMuted ? <VolumeX size={13} /> : <Volume2 size={13} />}
                  </button>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllAsRead}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:text-emerald-600 cursor-pointer"
                      title="Mark all as read"
                    >
                      <CheckCheck size={13} />
                    </button>
                  )}
                </div>
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                {notifications.length === 0 ? (
                  <div className="py-10 text-center flex flex-col items-center">
                    <CheckCircle2 size={24} className="text-emerald-500 mb-2" />
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      All caught up!
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      No new distribution alerts right now.
                    </p>
                  </div>
                ) : (
                  notifications.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => {
                        markAsRead(item.id);
                        if (item.link) {
                          setNotificationsOpen(false);
                          navigate(item.link);
                        }
                      }}
                      className={`p-3.5 flex items-start gap-3 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition ${
                        !item.read ? "bg-blue-50/30 dark:bg-blue-950/20" : ""
                      }`}
                    >
                      <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 mt-0.5">
                        {renderNotifIcon(item.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {item.title}
                          </p>
                          {!item.read && (
                            <span className="w-2 h-2 rounded-full bg-[#004AC6] shrink-0" />
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                          {item.message}
                        </p>
                        <div className="flex items-center justify-between gap-2 mt-1.5">
                          <p className="text-[10px] text-slate-400">
                            {item.createdAt}
                          </p>
                          {item.actionLabel && item.link && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#004AC6] dark:text-blue-400">
                              {item.actionLabel}
                              <ChevronRight size={11} />
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeNotification(item.id);
                        }}
                        className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                        title="Remove notification"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          type="button"
          className="h-9 w-9 grid place-items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 transition cursor-pointer shadow-2xs"
          title={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
        >
          {isDarkMode ? (
            <Sun size={17} className="text-amber-400" />
          ) : (
            <Moon size={17} />
          )}
        </button>

        {/* User Profile Dropdown */}
        <div className="relative hidden lg:flex" ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            type="button"
            className="flex items-center gap-2 p-1 pr-2.5 rounded-xl border border-slate-200/70 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/70 transition cursor-pointer shadow-2xs"
          >
            {avatarUrl && failedAvatarUrl !== avatarUrl ? (
              <img
                src={avatarUrl}
                alt={user?.name || "User"}
                className="w-7 h-7 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                onError={() => setFailedAvatarUrl(avatarUrl)}
              />
            ) : (
              <div className="w-7 h-7 rounded-lg bg-[#004AC6] text-white font-bold text-xs flex items-center justify-center shrink-0">
                {userInitial}
              </div>
            )}
            <div className="hidden md:flex flex-col text-left">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100 max-w-31.25 truncate leading-tight">
                {user?.name || displayName}
              </span>
              <span className="text-[10px] text-[#004AC6] dark:text-blue-400 font-semibold leading-tight">
                {user?.rank || "Platinum Master"}
              </span>
            </div>
            <ChevronDown size={14} className="text-slate-400 hidden sm:block" />
          </button>

          {dropdownOpen && (
            <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl py-2 z-50">
              <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800">
                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {displayName}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {user?.email || "distributor@ilumaa.com"}
                </p>
              </div>

              <div className="py-1">
                <Link
                  to="/profile"
                  onClick={() => setDropdownOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70"
                >
                  <User size={15} className="text-slate-400" />
                  <span>My Profile & Warehouse</span>
                </Link>
                <Link
                  to="/orders"
                  onClick={() => setDropdownOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70"
                >
                  <ShoppingBag size={15} className="text-slate-400" />
                  <span>Orders & Sales</span>
                </Link>
                <Link
                  to="/lock-inventory"
                  onClick={() => setDropdownOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70"
                >
                  <Boxes size={15} className="text-slate-400" />
                  <span>Lock Inventory</span>
                </Link>
                <Link
                  to="/wallet"
                  onClick={() => setDropdownOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70"
                >
                  <Wallet size={15} className="text-slate-400" />
                  <span>Wallet & Earnings</span>
                </Link>
              </div>

              <div className="pt-1 border-t border-slate-100 dark:border-slate-800">
                <button
                  onClick={handleLogout}
                  type="button"
                  className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                >
                  <LogOut size={15} />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
        <button
          onClick={() => setMobileOpen(true)}
          type="button"
          className="inline-flex lg:hidden p-2 rounded-xl text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>
      </div>
    </header>
  );
}
