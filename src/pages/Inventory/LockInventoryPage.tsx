import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  Eye,
  Lock,
  Package,
  RefreshCw,
  RotateCcw,
  Search,
  ShoppingBag,
  ShoppingCart,
  Store,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import PageHeader from "../../components/common/PageHeader";
import StatCard from "../../components/common/StatCard";
import {
  useLockInventoryQuery,
  useUpdateLockResalePriceMutation,
  useUpdateLockStatusMutation,
} from "../../hooks/queries/useDistributorQueries";
import { formatCurrency } from "../../utils/formatters";
import type { LockInventoryRecord } from "../../types/distributor";

const STATUS_BADGE: Record<string, string> = {
  LOCKED: "bg-blue-50 text-[#004AC6] border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800",
  HELD: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800",
  PARTIALLY_CONVERTED:
    "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800",
  CONVERTED_TO_ORDER:
    "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800",
  RELEASED: "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
  EXPIRED: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800",
  CANCELLED: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800",
};

export default function LockInventoryPage() {
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [draftResalePrice, setDraftResalePrice] = useState<string>("");

  const { data, isLoading, isFetching, refetch } = useLockInventoryQuery({
    status: statusFilter,
    search: search.trim() || undefined,
    limit: 100,
  });

  const updateStatusMutation = useUpdateLockStatusMutation();
  const updateResalePriceMutation = useUpdateLockResalePriceMutation();

  const studioBaseUrl = (
    import.meta.env.VITE_STUDIO_URL || "http://studio.localhost:5173"
  ).replace(/\/+$/, "");

  const handleStartEditPrice = (rec: LockInventoryRecord) => {
    setEditingPriceId(rec._id);
    setDraftResalePrice(String(rec.distributorResalePrice || rec.sellingPrice || ""));
  };

  const handleSaveResalePrice = async (id: string) => {
    const parsed = Number(draftResalePrice);
    if (Number.isNaN(parsed) || parsed <= 0) {
      toast.error("Enter a valid positive resell price");
      return;
    }
    try {
      await updateResalePriceMutation.mutateAsync({ id, resalePrice: parsed });
      setEditingPriceId(null);
    } catch {
      // Handled by mutation
    }
  };

  const handleCopyStudioLink = async (rec: LockInventoryRecord) => {
    const url = `${studioBaseUrl}/product/${rec.product}/distributor-price/distributor-detail?distributorId=${rec.distributor}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Copied Studio distributor resell link");
    } catch {
      toast.error("Unable to copy link");
    }
  };

  const records = data?.records || [];
  const summary = data?.summary || {
    totalRecords: 0,
    totalLockedUnits: 0,
    totalHoldUnits: 0,
    totalConvertedUnits: 0,
    totalValue: 0,
  };

  const handleAction = (
    rec: LockInventoryRecord,
    action: "CONFIRM_LOCK" | "RELEASE" | "CONVERT_TO_ORDER",
  ) => {
    updateStatusMutation.mutate({
      id: rec._id,
      payload: {
        action,
        quantity: rec.remainingQuantity,
      },
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Lock}
        title="My Lock Inventory"
        subtitle="Distributor-isolated stock reservations, custom resell pricing, lock references, and order conversion"
        onRefresh={() => refetch()}
        isRefreshing={isFetching}
        actions={
          <button
            type="button"
            onClick={() => navigate("/products")}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#004AC6] hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition cursor-pointer"
          >
            <ShoppingBag size={14} />
            <span>Browse Products</span>
          </button>
        }
      />

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Active Locked Units"
          value={summary.totalLockedUnits.toLocaleString("en-IN")}
          subtext={`${summary.totalRecords} total lock records`}
          icon={Lock}
          color="blue"
        />
        <StatCard
          label="Hold Stock Units"
          value={summary.totalHoldUnits.toLocaleString("en-IN")}
          subtext="Pending lock confirmation"
          icon={Clock}
          color="amber"
        />
        <StatCard
          label="Converted to Orders"
          value={summary.totalConvertedUnits.toLocaleString("en-IN")}
          subtext="Fulfilled without double deduction"
          icon={CheckCircle2}
          color="emerald"
        />
        <StatCard
          label="Total Lock Value"
          value={formatCurrency(summary.totalValue)}
          subtext="At distributor resale price"
          icon={ShoppingCart}
          color="indigo"
        />
      </div>

      {/* Filters Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Reference ID, Product, SKU, Business, or Vendor..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white outline-none focus:border-[#004AC6]"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {[
            "ALL",
            "LOCKED",
            "HELD",
            "PARTIALLY_CONVERTED",
            "CONVERTED_TO_ORDER",
            "RELEASED",
            "EXPIRED",
          ].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                statusFilter === st
                  ? "bg-[#004AC6] text-white border-[#004AC6]"
                  : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300"
              }`}
            >
              {st.replaceAll("_", " ")}
            </button>
          ))}
        </div>
      </div>

      {/* Locked Inventory Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 uppercase text-[10px] font-bold">
              <tr>
                <th className="px-4 py-3">Lock Ref &amp; Date</th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Business &amp; Vendor</th>
                <th className="px-4 py-3 text-right">Locked / Rem.</th>
                <th className="px-4 py-3 text-right">Resale Price</th>
                <th className="px-4 py-3 text-right">Total Value</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                    <RefreshCw size={18} className="inline animate-spin mr-2" />
                    Loading your locked inventory...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                    No locked inventory records found. Lock stock from Browse Products to reserve inventory.
                  </td>
                </tr>
              ) : (
                records.map((rec) => {
                  const isActive =
                    rec.status === "LOCKED" ||
                    rec.status === "HELD" ||
                    rec.status === "PARTIALLY_CONVERTED";
                  return (
                    <tr
                      key={rec._id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition"
                    >
                      <td className="px-4 py-3">
                        <p className="font-mono font-bold text-[#004AC6] dark:text-blue-400">
                          {rec.referenceId}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {new Date(rec.lockDate).toLocaleDateString("en-IN")}
                          {rec.expiryDate && (
                            <> · Exp: {new Date(rec.expiryDate).toLocaleDateString("en-IN")}</>
                          )}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <div
                          onClick={() => navigate(`/lock-inventory/${rec._id}`)}
                          className="flex items-center gap-2.5 cursor-pointer group"
                        >
                          {rec.productImage ? (
                            <img
                              src={rec.productImage}
                              alt={rec.productName}
                              className="w-9 h-9 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                            />
                          ) : (
                            <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 shrink-0">
                              <Package size={15} />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 dark:text-white group-hover:text-[#004AC6] truncate max-w-[190px]">
                              {rec.productName}
                            </p>
                            <p className="text-[10px] font-mono text-slate-500">
                              SKU: {rec.sku || "N/A"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1">
                          <Building2 size={12} className="text-slate-400" />
                          {rec.businessName}
                        </p>
                        {rec.vendorName && (
                          <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                            <Store size={11} className="text-slate-400" />
                            {rec.vendorName}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-slate-900 dark:text-white">
                        {rec.remainingQuantity} / {rec.lockedQuantity}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {editingPriceId === rec._id ? (
                          <div className="inline-flex items-center gap-1 justify-end">
                            <input
                              type="number"
                              min={1}
                              value={draftResalePrice}
                              onChange={(e) => setDraftResalePrice(e.target.value)}
                              className="w-20 px-2 py-1 rounded-lg border border-[#004AC6] bg-white dark:bg-slate-950 text-xs font-bold text-right outline-none"
                              autoFocus
                            />
                            <button
                              type="button"
                              disabled={updateResalePriceMutation.isPending}
                              onClick={() => handleSaveResalePrice(rec._id)}
                              className="p-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                              title="Save Resell Price"
                            >
                              <Check size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingPriceId(null)}
                              className="p-1 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 cursor-pointer"
                              title="Cancel"
                            >
                              <X size={13} />
                            </button>
                          </div>
                        ) : (
                          <div>
                            <div className="inline-flex items-center gap-1.5 justify-end">
                              <span className="font-bold text-slate-900 dark:text-white">
                                {formatCurrency(rec.distributorResalePrice)}
                              </span>
                              {isActive && (
                                <button
                                  type="button"
                                  onClick={() => handleStartEditPrice(rec)}
                                  className="p-1 rounded-md text-slate-400 hover:text-[#004AC6] hover:bg-blue-50 dark:hover:bg-slate-800 cursor-pointer"
                                  title="Set custom resell price"
                                >
                                  <Edit3 size={12} />
                                </button>
                              )}
                            </div>
                            <p className="text-[10px] text-slate-400">
                              Studio: {formatCurrency(rec.sellingPrice)}
                            </p>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-extrabold text-[#004AC6] dark:text-blue-400">
                        {formatCurrency(rec.totalLockValue)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            STATUS_BADGE[rec.status] || STATUS_BADGE.LOCKED
                          }`}
                        >
                          {rec.status.replaceAll("_", " ")}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => navigate(`/lock-inventory/${rec._id}`)}
                            className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-blue-50 hover:text-[#004AC6] cursor-pointer"
                            title="View Product Inventory & Referral Details"
                          >
                            <Eye size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopyStudioLink(rec)}
                            className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-blue-50 hover:text-[#004AC6] cursor-pointer"
                            title="Copy Studio Distributor Resell URL"
                          >
                            <Copy size={12} />
                          </button>
                          {isActive && (
                            <>
                              {rec.status === "HELD" && (
                                <button
                                  type="button"
                                  disabled={updateStatusMutation.isPending}
                                  onClick={() => handleAction(rec, "CONFIRM_LOCK")}
                                  className="px-2 py-1 rounded-lg bg-blue-50 text-[#004AC6] hover:bg-blue-100 text-[10px] font-bold cursor-pointer"
                                >
                                  Confirm Lock
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={updateStatusMutation.isPending}
                                onClick={() => handleAction(rec, "CONVERT_TO_ORDER")}
                                className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-[10px] font-bold cursor-pointer"
                              >
                                Convert Order
                              </button>
                              <button
                                type="button"
                                disabled={updateStatusMutation.isPending}
                                onClick={() => handleAction(rec, "RELEASE")}
                                className="px-2 py-1 rounded-lg bg-slate-100 text-slate-600 hover:bg-rose-50 hover:text-rose-600 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                                title="Release stock back to available inventory"
                              >
                                <RotateCcw size={11} />
                                Release
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
