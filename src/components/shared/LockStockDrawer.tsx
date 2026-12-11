import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Lock,
  Minus,
  Package,
  Plus,
  ShoppingCart,
  Trash2,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { useLockStockStore } from "../../stores/useLockStockStore";
import { useAppSelector } from "../../redux/store";
import { useWorkspaceStore } from "../../stores/useWorkspaceStore";
import { useLockStockMutation } from "../../hooks/queries/useDistributorQueries";

export default function LockStockDrawer() {
  const navigate = useNavigate();
  const { user } = useAppSelector((state) => state.auth);
  const { settings } = useWorkspaceStore();
  const {
    items,
    drawerOpen,
    setDrawerOpen,
    updateLockedQty,
    removeLockedItem,
    clearLockedStock,
  } = useLockStockStore();

  const [reservationNote, setReservationNote] = useState("");
  const [expiryDays, setExpiryDays] = useState(7);
  const lockStockMutation = useLockStockMutation();

  const summary = useMemo(() => {
    const skuCount = items.length;
    const totalUnits = items.reduce((sum, i) => sum + i.lockedQty, 0);
    const totalValue = items.reduce(
      (sum, i) => sum + i.unitPrice * i.lockedQty,
      0,
    );
    return { skuCount, totalUnits, totalValue };
  }, [items]);

  if (!drawerOpen) return null;

  const hubName =
    user?.distributorProfile?.warehouseName ||
    settings.warehouseName ||
    "Primary Distributor Hub";
  const distributorId = user?.distributorId || "DIST-HUB";

  const handleConfirmAllocation = async () => {
    if (items.length === 0) return;
    try {
      await lockStockMutation.mutateAsync({
        items: items.map((i) => ({
          productId: i.productId,
          quantity: i.lockedQty,
          unitPrice: i.unitPrice,
        })),
        expiryDays,
        notes: reservationNote || `Locked for ${hubName} (${distributorId})`,
        mode: "LOCKED",
      });
      clearLockedStock();
      setReservationNote("");
      setDrawerOpen(false);
      navigate("/lock-inventory");
    } catch {
      // Error toast handled by mutation hook
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex justify-end"
      onClick={() => setDrawerOpen(false)}
    >
      <aside
        role="dialog"
        aria-label="Locked Stock Drawer"
        className="w-full max-w-md h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/50 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-[#004AC6] dark:text-blue-400 border border-blue-100 dark:border-blue-900 flex items-center justify-center">
              <ShoppingCart size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Locked Stock Cart
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/50 text-[#004AC6] dark:text-blue-400 border border-blue-200 dark:border-blue-900 text-[10px] font-black">
                  {summary.skuCount} SKU{summary.skuCount === 1 ? "" : "s"}
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Reserved inventory queue for your distribution hub
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
            aria-label="Close locked stock drawer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Distributor Hub Info Strip */}
        <div className="px-5 py-3 bg-slate-50/50 dark:bg-slate-800/30 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px] shrink-0">
          <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 font-semibold min-w-0">
            <Building2 size={13} className="text-[#004AC6] shrink-0" />
            <span className="truncate">{hubName}</span>
          </div>
          <span className="font-mono font-bold text-slate-500 dark:text-slate-400 shrink-0">
            {distributorId}
          </span>
        </div>

        {/* Locked Items List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-2">
              <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center">
                <Lock size={22} />
              </div>
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                No stock locked yet
              </p>
              <p className="text-xs text-slate-500 max-w-xs">
                Browse Studio products and click &quot;Lock Stock&quot; to reserve inventory units here.
              </p>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.productId}
                className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 shadow-2xs space-y-3"
              >
                <div className="flex items-start gap-3">
                  <div className="w-14 h-14 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 overflow-hidden shrink-0 flex items-center justify-center">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Package size={18} className="text-slate-400" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-xs font-extrabold text-slate-900 dark:text-white line-clamp-2 leading-snug">
                        {item.name}
                      </h3>
                      <button
                        type="button"
                        onClick={() => {
                          removeLockedItem(item.productId);
                          toast.success(`Unlocked ${item.name}`);
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer shrink-0"
                        title="Remove locked item"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[10px] text-slate-500">
                      {item.sku && (
                        <span className="font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                          {item.sku}
                        </span>
                      )}
                      <span>{item.category}</span>
                      <span>• {item.vendor}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                  {/* Qty Stepper */}
                  <div className="flex items-center gap-2">
                    <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 overflow-hidden">
                      <button
                        type="button"
                        onClick={() =>
                          updateLockedQty(item.productId, item.lockedQty - 1)
                        }
                        className="w-7 h-7 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer"
                        aria-label="Decrease locked quantity"
                      >
                        <Minus size={12} />
                      </button>
                      <span className="px-2.5 text-xs font-black text-slate-900 dark:text-white min-w-[28px] text-center">
                        {item.lockedQty}
                      </span>
                      <button
                        type="button"
                        disabled={
                          item.availableStock > 0 &&
                          item.lockedQty >= item.availableStock
                        }
                        onClick={() =>
                          updateLockedQty(item.productId, item.lockedQty + 1)
                        }
                        className="w-7 h-7 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        aria-label="Increase locked quantity"
                      >
                        <Plus size={12} />
                      </button>
                    </div>
                    {item.availableStock > 0 && (
                      <span className="text-[10px] text-slate-400 font-medium">
                        Max {item.availableStock}
                      </span>
                    )}
                  </div>

                  {/* Subtotal */}
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 block">
                      ₹{item.unitPrice.toLocaleString("en-IN")} × {item.lockedQty}
                    </span>
                    <span className="text-xs font-black text-slate-900 dark:text-white">
                      ₹{(item.unitPrice * item.lockedQty).toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Summary & Actions */}
        {items.length > 0 && (
          <div className="p-5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 space-y-3.5 shrink-0">
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                  Allocation / Dispatch Note (Optional)
                </label>
                <input
                  type="text"
                  value={reservationNote}
                  onChange={(e) => setReservationNote(e.target.value)}
                  placeholder="e.g. Hold for weekend district dispatch"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:border-[#004AC6]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                  Lock Expiry
                </label>
                <select
                  value={expiryDays}
                  onChange={(e) => setExpiryDays(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#004AC6]"
                >
                  <option value={3}>3 Days</option>
                  <option value={7}>7 Days</option>
                  <option value={14}>14 Days</option>
                  <option value={30}>30 Days</option>
                </select>
              </div>
            </div>

            <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-500">
                <span>Locked SKUs / Units</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {summary.skuCount} SKUs ({summary.totalUnits} units)
                </span>
              </div>
              <div className="flex justify-between items-baseline pt-1 border-t border-slate-100 dark:border-slate-800">
                <span className="font-bold text-slate-700 dark:text-slate-300">
                  Estimated Stock Value
                </span>
                <span className="text-base font-black text-[#004AC6] dark:text-blue-400">
                  ₹{summary.totalValue.toLocaleString("en-IN")}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  clearLockedStock();
                  toast.success("Locked stock queue cleared");
                }}
                className="px-3.5 py-2.5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-white dark:bg-slate-900 text-rose-600 text-xs font-bold hover:bg-rose-50 dark:hover:bg-rose-950/30 transition cursor-pointer"
              >
                Clear All
              </button>
              <button
                type="button"
                disabled={lockStockMutation.isPending}
                onClick={handleConfirmAllocation}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#004AC6] hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition cursor-pointer disabled:opacity-60"
              >
                <CheckCircle2 size={14} />
                <span>{lockStockMutation.isPending ? "Locking Stock..." : "Confirm Stock Lock"}</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
