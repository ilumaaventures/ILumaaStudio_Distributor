import { useState } from "react";
import Modal from "../common/Modal";
import {
  addSkuSchema,
  stockAdjustmentSchema,
} from "../../schemas/distributorSchemas";
import {
  useAddSkuMutation,
  useAdjustStockMutation,
} from "../../hooks/queries/useDistributorQueries";
import type { InventoryItem } from "../../types/distributor";

interface StockAdjustmentModalProps {
  item: InventoryItem | null;
  onClose: () => void;
}

export function StockAdjustmentModal({ item, onClose }: StockAdjustmentModalProps) {
  const adjustStock = useAdjustStockMutation();
  const [form, setForm] = useState({
    type: "restock" as "restock" | "deduct" | "transfer",
    quantity: 50,
    targetWarehouse: "South Fulfillment Node - BLR",
    reason: "Scheduled warehouse replenishment",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  if (!item) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = stockAdjustmentSchema.safeParse(form);
    if (!parsed.success) {
      const nextErr: Record<string, string> = {};
      parsed.error.issues.forEach((iss) => {
        nextErr[String(iss.path[0] || "form")] = iss.message;
      });
      setErrors(nextErr);
      return;
    }
    setErrors({});
    await adjustStock.mutateAsync({ id: item.id, payload: parsed.data });
    onClose();
  };

  return (
    <Modal
      open={Boolean(item)}
      onClose={onClose}
      title={`Adjust Stock · ${item.sku}`}
      subtitle={`${item.name} · Current Stock: ${item.inStock} units`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-3 gap-2">
          {(["restock", "deduct", "transfer"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setForm({ ...form, type: t })}
              className={`py-2 rounded-xl text-xs font-bold border capitalize cursor-pointer transition ${
                form.type === t
                  ? "bg-[#004AC6] text-white border-[#004AC6]"
                  : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700"
              }`}
            >
              {t === "restock" ? "+ Restock" : t === "deduct" ? "- Deduct" : "Transfer Hub"}
            </button>
          ))}
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
            Quantity (Units)
          </label>
          <input
            type="number"
            min={1}
            value={form.quantity}
            onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
          />
          {errors.quantity && (
            <p className="text-[11px] text-rose-600 mt-1">{errors.quantity}</p>
          )}
        </div>

        {form.type === "transfer" && (
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Destination Warehouse Hub
            </label>
            <select
              value={form.targetWarehouse}
              onChange={(e) => setForm({ ...form, targetWarehouse: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
            >
              <option value="ILumaa Central Hub - Delhi">ILumaa Central Hub - Delhi</option>
              <option value="South Fulfillment Node - BLR">South Fulfillment Node - BLR</option>
              <option value="West Distribution Depot - BOM">West Distribution Depot - BOM</option>
            </select>
          </div>
        )}

        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
            Audit Reason
          </label>
          <input
            type="text"
            value={form.reason}
            onChange={(e) => setForm({ ...form, reason: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
          />
          {errors.reason && (
            <p className="text-[11px] text-rose-600 mt-1">{errors.reason}</p>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={adjustStock.isPending}
            className="px-4 py-2 rounded-xl bg-[#004AC6] hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
          >
            {adjustStock.isPending ? "Saving..." : "Apply Stock Update"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

interface AddSkuModalProps {
  open: boolean;
  onClose: () => void;
}

export function AddSkuModal({ open, onClose }: AddSkuModalProps) {
  const addSku = useAddSkuMutation();
  const [form, setForm] = useState({
    sku: "",
    name: "",
    category: "Skincare",
    warehouse: "ILumaa Central Hub - Delhi",
    inStock: 100,
    threshold: 40,
    unitPrice: 950,
    mrp: 1299,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = addSkuSchema.safeParse(form);
    if (!parsed.success) {
      const nextErr: Record<string, string> = {};
      parsed.error.issues.forEach((iss) => {
        nextErr[String(iss.path[0] || "form")] = iss.message;
      });
      setErrors(nextErr);
      return;
    }
    setErrors({});
    await addSku.mutateAsync(parsed.data);
    setForm({
      sku: "",
      name: "",
      category: "Skincare",
      warehouse: "ILumaa Central Hub - Delhi",
      inStock: 100,
      threshold: 40,
      unitPrice: 950,
      mrp: 1299,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Register New Warehouse SKU"
      subtitle="Add a product batch into your regional distributor inventory"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              SKU Code *
            </label>
            <input
              type="text"
              value={form.sku}
              onChange={(e) => setForm({ ...form, sku: e.target.value })}
              placeholder="ILM-GLW-045"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono uppercase"
            />
            {errors.sku && <p className="text-[11px] text-rose-600 mt-1">{errors.sku}</p>}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Category *
            </label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
            >
              <option value="Skincare">Skincare</option>
              <option value="Sun Care">Sun Care</option>
              <option value="Cosmetics">Cosmetics</option>
              <option value="Facial Oils">Facial Oils</option>
              <option value="Wellness">Wellness</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
            Product Title *
          </label>
          <input
            type="text"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="e.g. Ilumaa Niacinamide Barrier Mist 100ml"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
          />
          {errors.name && <p className="text-[11px] text-rose-600 mt-1">{errors.name}</p>}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Initial Stock
            </label>
            <input
              type="number"
              value={form.inStock}
              onChange={(e) => setForm({ ...form, inStock: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Min Alert
            </label>
            <input
              type="number"
              value={form.threshold}
              onChange={(e) => setForm({ ...form, threshold: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              B2B Rate (₹)
            </label>
            <input
              type="number"
              value={form.unitPrice}
              onChange={(e) => setForm({ ...form, unitPrice: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              MRP (₹)
            </label>
            <input
              type="number"
              value={form.mrp}
              onChange={(e) => setForm({ ...form, mrp: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={addSku.isPending}
            className="px-4 py-2 rounded-xl bg-[#004AC6] hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
          >
            {addSku.isPending ? "Registering..." : "Add Warehouse SKU"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
