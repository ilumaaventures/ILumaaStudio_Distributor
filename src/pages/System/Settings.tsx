import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Bell,
  Calculator,
  ChevronRight,
  Headset,
  Shield,
  Warehouse,
  type LucideIcon,
} from "lucide-react";
import { useAppSelector } from "../../redux/store";
import WarehouseOperationsSettings from "./settings/WarehouseOperationsSettings";
import SecuritySettings from "./settings/SecuritySettings";
import NotificationSettings from "./settings/NotificationSettings";
import CommissionCalculatorSettings from "./settings/CommissionCalculatorSettings";
import SupportTicketPage from "../Support/SupportTicketPage";

interface SettingModule {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
  color: string;
}

const SETTING_MODULES: SettingModule[] = [
  {
    id: "warehouse",
    title: "Warehouse & Operations",
    description:
      "Configure primary warehouse hub, GSTIN, same-day dispatch cutoff, low-stock thresholds, and portal theme.",
    icon: Warehouse,
    color:
      "bg-blue-50 text-blue-600 border-blue-100 dark:bg-blue-950/40 dark:border-blue-900",
  },

  {
    id: "security",
    title: "Security & Authentication",
    description:
      "Manage password resets via OTP, login alert policies, payout safeguards, and active sessions.",
    icon: Shield,
    color:
      "bg-cyan-50 text-cyan-600 border-cyan-100 dark:bg-cyan-950/40 dark:border-cyan-900",
  },
  {
    id: "notifications",
    title: "Notifications & Alerts",
    description:
      "Customize email dispatch digests, SMS low-stock warnings, and MLM network commission triggers.",
    icon: Bell,
    color:
      "bg-amber-50 text-amber-600 border-amber-100 dark:bg-amber-950/40 dark:border-amber-900",
  },
  {
    id: "calculator",
    title: "Commission Calculator",
    description:
      "Simulate Product Recommendation Pool payouts across SuperAdmin-allowed levels using geometric decay.",
    icon: Calculator,
    color:
      "bg-emerald-50 text-emerald-600 border-emerald-100 dark:bg-emerald-950/40 dark:border-emerald-900",
  },
  {
    id: "support",
    title: "Support & Helpdesk",
    description:
      "Raise and track operational, payout, or network support tickets with ILUMAA SuperAdmin.",
    icon: Headset,
    color:
      "bg-rose-50 text-rose-600 border-rose-100 dark:bg-rose-950/40 dark:border-rose-900",
  },
];

export default function Settings() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAppSelector((state) => state.auth);

  const activeTab = searchParams.get("tab") || "overview";

  const handleSelectTab = (id: string) => {
    if (id === "overview") setSearchParams({});
    else setSearchParams({ tab: id });
  };

  const activeModuleObj = useMemo(
    () => SETTING_MODULES.find((m) => m.id === activeTab) || null,
    [activeTab],
  );

  const renderActiveModule = () => {
    switch (activeTab) {
      case "warehouse":
        return <WarehouseOperationsSettings />;
      case "security":
        return <SecuritySettings />;
      case "notifications":
        return <NotificationSettings />;
      case "calculator":
        return <CommissionCalculatorSettings />;
      case "support":
        return <SupportTicketPage />;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar (Software Settings Style) */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            {activeTab !== "overview" && (
              <button
                type="button"
                onClick={() => handleSelectTab("overview")}
                className="p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-2xl shadow-2xs transition cursor-pointer mr-1"
                title="Back to Settings Overview"
              >
                <ArrowLeft size={16} />
              </button>
            )}
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              System Settings &amp; Preferences
            </span>
          </div>

          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-0.5 flex items-center gap-2">
            {activeModuleObj
              ? activeModuleObj.title
              : "Distributor System Settings"}
          </h1>
          <p className="text-xs text-slate-500 font-semibold mt-1">
            {activeModuleObj
              ? activeModuleObj.description
              : `Logged in as: ${user?.name || "Distributor Partner"} (${(user?.role || "DISTRIBUTOR").toUpperCase()}). Configure warehouse operations, compliance, security, and support preferences.`}
          </p>
        </div>

        {/* Role & Distributor ID Pills */}
        <div className="flex items-center gap-2 flex-wrap">
          {user?.distributorId && (
            <span className="px-3 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-mono font-bold text-xs rounded-full shadow-2xs">
              ID: {user.distributorId}
            </span>
          )}
          <span className="px-3 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs rounded-full shadow-2xs">
            Role:{" "}
            <strong className="text-indigo-600 dark:text-indigo-400 uppercase">
              {user?.role || "Distributor"}
            </strong>
          </span>
        </div>
      </div>

      {/* Content Area */}
      {activeTab === "overview" || !activeModuleObj ? (
        <div className="space-y-8">
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {SETTING_MODULES.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTab(item.id)}
                  className="group rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 text-left shadow-2xs transition-all hover:-translate-y-1 hover:border-indigo-400 dark:hover:border-indigo-500 hover:shadow-md cursor-pointer flex flex-col justify-between"
                >
                  <div>
                    <div
                      className={`mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border ${item.color}`}
                    >
                      <Icon size={24} />
                    </div>

                    <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition">
                      {item.title}
                    </h3>

                    <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400 font-semibold">
                      {item.description}
                    </p>
                  </div>

                  <div className="mt-6 flex items-center text-xs font-extrabold text-indigo-600 dark:text-indigo-400 group-hover:translate-x-1 transition-transform">
                    Configure Settings
                    <ChevronRight size={16} className="ml-1" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="pt-1">{renderActiveModule()}</div>
      )}
    </div>
  );
}
