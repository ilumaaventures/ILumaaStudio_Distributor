import { useState } from "react";
import { Building2, Lock, Save, ShieldCheck, UserRound } from "lucide-react";
import toast from "react-hot-toast";
import PageHeader from "../../components/common/PageHeader";
import StatusBadge from "../../components/common/StatusBadge";
import { useAppDispatch, useAppSelector } from "../../redux/store";
import { updateUserProfile } from "../../redux/authReducer";

export default function Profile() {
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((state) => state.auth);
  const [activeTab, setActiveTab] = useState<"warehouse" | "security">("warehouse");

  const [warehouseData, setWarehouseData] = useState({
    name: user?.name || "Aarav Mehta",
    warehouseName:
      user?.distributorProfile?.warehouseName ||
      user?.businessProfile?.trade_name ||
      "ILumaa Central Distribution Hub",
    legalBusinessName:
      user?.businessProfile?.legal_business_name ||
      "ILumaa Logistics & Retail Private Limited",
    gstin: user?.distributorProfile?.gstin || "07AAACI1122D1Z8",
    email: user?.email || "distributor@ilumaa.com",
    phone: user?.phone || "+91 98765 43210",
    warehouseLocation:
      user?.distributorProfile?.warehouseLocation ||
      "Plot 45, Okhla Industrial Area Phase III, New Delhi - 110020",
  });

  const handleSaveWarehouse = (e: React.FormEvent) => {
    e.preventDefault();
    dispatch(
      updateUserProfile({
        name: warehouseData.name,
        phone: warehouseData.phone,
        distributorProfile: {
          warehouseName: warehouseData.warehouseName,
          gstin: warehouseData.gstin,
          warehouseLocation: warehouseData.warehouseLocation,
        },
        businessProfile: {
          legal_business_name: warehouseData.legalBusinessName,
          trade_name: warehouseData.warehouseName,
        },
      }),
    );
    toast.success("Distributor profile & warehouse details updated!");
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        icon={UserRound}
        title="Distributor Hub & Profile"
        subtitle="Manage warehouse facility specifications, GST credentials, and account security"
        actions={<StatusBadge status={user?.kycStatus || "Verified"} />}
      />

      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        <button
          type="button"
          onClick={() => setActiveTab("warehouse")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === "warehouse"
              ? "bg-[#004AC6] text-white shadow-xs"
              : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          }`}
        >
          <Building2 size={15} />
          <span>Warehouse & Operations</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("security")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === "security"
              ? "bg-[#004AC6] text-white shadow-xs"
              : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          }`}
        >
          <Lock size={15} />
          <span>Security & KYC</span>
        </button>
      </div>

      {activeTab === "warehouse" && (
        <form
          onSubmit={handleSaveWarehouse}
          className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Primary Contact Person
              </label>
              <input
                type="text"
                value={warehouseData.name}
                onChange={(e) =>
                  setWarehouseData({ ...warehouseData, name: e.target.value })
                }
                className="w-full text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Facility / Warehouse Name
              </label>
              <input
                type="text"
                value={warehouseData.warehouseName}
                onChange={(e) =>
                  setWarehouseData({ ...warehouseData, warehouseName: e.target.value })
                }
                className="w-full text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Legal Entity Name
              </label>
              <input
                type="text"
                value={warehouseData.legalBusinessName}
                onChange={(e) =>
                  setWarehouseData({
                    ...warehouseData,
                    legalBusinessName: e.target.value,
                  })
                }
                className="w-full text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Registered GSTIN
              </label>
              <input
                type="text"
                value={warehouseData.gstin}
                onChange={(e) =>
                  setWarehouseData({
                    ...warehouseData,
                    gstin: e.target.value.toUpperCase(),
                  })
                }
                className="w-full text-xs font-mono font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Registered Email
              </label>
              <input
                type="email"
                value={warehouseData.email}
                disabled
                className="w-full text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/60 px-3.5 py-2.5 opacity-70 cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Operations Contact Phone
              </label>
              <input
                type="text"
                value={warehouseData.phone}
                onChange={(e) =>
                  setWarehouseData({ ...warehouseData, phone: e.target.value })
                }
                className="w-full text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              Warehouse Dispatch Address
            </label>
            <textarea
              rows={3}
              value={warehouseData.warehouseLocation}
              onChange={(e) =>
                setWarehouseData({
                  ...warehouseData,
                  warehouseLocation: e.target.value,
                })
              }
              className="w-full text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5"
            />
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#004AC6] hover:bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              <Save size={15} />
              <span>Save Profile Changes</span>
            </button>
          </div>
        </form>
      )}

      {activeTab === "security" && (
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-4">
          <div className="flex items-center gap-3 p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/50">
            <ShieldCheck size={22} className="text-emerald-600 shrink-0" />
            <div>
              <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                Enterprise Distributor KYC Verified
              </p>
              <p className="text-[11px] text-slate-500">
                GSTIN, Corporate PAN, and Settlement Bank Account are verified for instant NEFT payouts.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-2 text-xs">
            <p className="font-bold text-slate-900 dark:text-white">
              Active Portal Session
            </p>
            <p className="text-slate-500">
              Distributor ID: <span className="font-mono font-bold">{user?.distributorId || "DIST-001"}</span> · Role: <span className="font-bold uppercase">{user?.role || "distributor"}</span>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
