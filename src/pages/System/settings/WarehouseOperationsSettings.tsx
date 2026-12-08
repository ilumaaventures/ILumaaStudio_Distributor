import { useState } from "react";
import { RotateCcw, Save } from "lucide-react";
import toast from "react-hot-toast";
import { useWorkspaceStore } from "../../../stores/useWorkspaceStore";
import { warehouseSettingsSchema } from "../../../schemas/distributorSchemas";
import { useTheme } from "../../../context/ThemeContext";

export default function WarehouseOperationsSettings() {
  const { settings, updateSettings, resetSettings } = useWorkspaceStore();
  const { isDarkMode, toggleTheme } = useTheme();
  const [form, setForm] = useState(settings);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = warehouseSettingsSchema.safeParse(form);
    if (!parsed.success) {
      const nextErr: Record<string, string> = {};
      parsed.error.issues.forEach((iss) => {
        nextErr[String(iss.path[0] || "form")] = iss.message;
      });
      setErrors(nextErr);
      toast.error("Please fix validation errors before saving");
      return;
    }
    setErrors({});
    updateSettings(parsed.data);
    toast.success("Distributor workspace settings saved");
  };

  const handleReset = () => {
    resetSettings();
    setForm(useWorkspaceStore.getState().settings);
    setErrors({});
    toast.success("Settings restored to defaults");
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <form onSubmit={handleSave} className="space-y-5">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Warehouse &amp; Tax Configuration
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Configure primary dispatch hub details, GSTIN, and stock thresholds.
              </p>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              <RotateCcw size={13} /> Reset Defaults
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Primary Warehouse Name
              </label>
              <input
                type="text"
                value={form.warehouseName}
                onChange={(e) => setForm({ ...form, warehouseName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium outline-none focus:border-indigo-500"
              />
              {errors.warehouseName && (
                <p className="text-[11px] text-rose-600 mt-1">{errors.warehouseName}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Hub Code
              </label>
              <input
                type="text"
                value={form.warehouseCode}
                onChange={(e) => setForm({ ...form, warehouseCode: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono uppercase outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                GSTIN Registration
              </label>
              <input
                type="text"
                value={form.gstin}
                onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono uppercase outline-none focus:border-indigo-500"
              />
              {errors.gstin && (
                <p className="text-[11px] text-rose-600 mt-1">{errors.gstin}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Dispatch Support Email
              </label>
              <input
                type="email"
                value={form.supportEmail}
                onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs outline-none focus:border-indigo-500"
              />
              {errors.supportEmail && (
                <p className="text-[11px] text-rose-600 mt-1">{errors.supportEmail}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Same-Day Dispatch Cutoff Time
              </label>
              <input
                type="time"
                value={form.dispatchCutoffTime}
                onChange={(e) => setForm({ ...form, dispatchCutoffTime: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Default Low Stock Alert Threshold
              </label>
              <input
                type="number"
                value={form.lowStockAlertThreshold}
                onChange={(e) =>
                  setForm({ ...form, lowStockAlertThreshold: Number(e.target.value) })
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold outline-none focus:border-indigo-500"
              />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3">
            Automation &amp; Interface Preferences
          </h2>

          <div className="space-y-3 text-xs">
            {[
              {
                key: "autoConfirmPrepaidOrders" as const,
                title: "Auto-Confirm Prepaid Wholesale Orders",
                desc: "Immediately allocate warehouse stock when prepaid payment succeeds.",
              },
              {
                key: "compactTables" as const,
                title: "Compact Table Row Density",
                desc: "Show more rows per viewport in Orders, Inventory, and Ledger tables.",
              },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between gap-4 p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700 cursor-pointer"
              >
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">{item.title}</p>
                  <p className="text-[11px] text-slate-500">{item.desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={form[item.key]}
                  onChange={(e) => setForm({ ...form, [item.key]: e.target.checked })}
                  className="w-4 h-4 accent-[#004AC6] cursor-pointer"
                />
              </label>
            ))}

            <div className="flex items-center justify-between gap-4 p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700">
              <div>
                <p className="font-bold text-slate-900 dark:text-white">
                  Portal Color Theme
                </p>
                <p className="text-[11px] text-slate-500">
                  Currently using {isDarkMode ? "Enterprise Dark Mode" : "Light Software Theme"}
                </p>
              </div>
              <button
                type="button"
                onClick={toggleTheme}
                className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold cursor-pointer"
              >
                Switch to {isDarkMode ? "Light" : "Dark"}
              </button>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#004AC6] hover:bg-blue-700 text-white text-xs font-bold shadow-sm cursor-pointer"
          >
            <Save size={15} />
            <span>Save Workspace Settings</span>
          </button>
        </div>
      </form>
    </div>
  );
}
