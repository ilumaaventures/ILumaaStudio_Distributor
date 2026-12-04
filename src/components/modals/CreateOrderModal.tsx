import { useState } from "react";
import { ShoppingCart } from "lucide-react";
import Modal from "../common/Modal";
import { createOrderSchema } from "../../schemas/distributorSchemas";
import {
  useCreateOrderMutation,
  useInventoryQuery,
} from "../../hooks/queries/useDistributorQueries";
import { formatCurrency } from "../../utils/formatters";

interface CreateOrderModalProps {
  open: boolean;
  onClose: () => void;
}

export default function CreateOrderModal({ open, onClose }: CreateOrderModalProps) {
  const { data: inventory = [] } = useInventoryQuery();
  const createOrder = useCreateOrderMutation();

  const [form, setForm] = useState({
    retailer: "",
    contact: "",
    email: "",
    city: "",
    state: "",
    paymentStatus: "Paid" as "Paid" | "Pending" | "Credit Terms",
    warehouseHub: "ILumaa Central Hub - Delhi",
    sku: inventory[0]?.sku || "ILM-SUN-022",
    quantity: 20,
    notes: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const selectedSkuItem = inventory.find((i) => i.sku === form.sku);
  const estimatedTotal = (selectedSkuItem?.unitPrice ?? 950) * (Number(form.quantity) || 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = createOrderSchema.safeParse(form);
    if (!parsed.success) {
      const nextErr: Record<string, string> = {};
      parsed.error.issues.forEach((iss) => {
        nextErr[String(iss.path[0] || "form")] = iss.message;
      });
      setErrors(nextErr);
      return;
    }

    setErrors({});
    await createOrder.mutateAsync(parsed.data);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create Wholesale Dispatch Order"
      subtitle="Allocate stock and generate B2B dispatch invoice for a retailer or sub-hub"
      maxWidthClass="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Retailer / Partner Name *
            </label>
            <input
              type="text"
              value={form.retailer}
              onChange={(e) => setForm({ ...form, retailer: e.target.value })}
              placeholder="e.g. Apex Wellness Mart"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
            {errors.retailer && (
              <p className="text-[11px] text-rose-600 mt-1">{errors.retailer}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Contact Phone *
            </label>
            <input
              type="text"
              value={form.contact}
              onChange={(e) => setForm({ ...form, contact: e.target.value })}
              placeholder="+91 98765 43210"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
            {errors.contact && (
              <p className="text-[11px] text-rose-600 mt-1">{errors.contact}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              City *
            </label>
            <input
              type="text"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              placeholder="Lucknow"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
            {errors.city && (
              <p className="text-[11px] text-rose-600 mt-1">{errors.city}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              State *
            </label>
            <input
              type="text"
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              placeholder="Uttar Pradesh"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
            {errors.state && (
              <p className="text-[11px] text-rose-600 mt-1">{errors.state}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Select SKU *
            </label>
            <select
              value={form.sku}
              onChange={(e) => setForm({ ...form, sku: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
            >
              {inventory.map((item) => (
                <option key={item.id} value={item.sku}>
                  {item.sku} — {item.name} ({item.inStock} avail)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Dispatch Quantity *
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
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Payment Terms
            </label>
            <select
              value={form.paymentStatus}
              onChange={(e) =>
                setForm({
                  ...form,
                  paymentStatus: e.target.value as "Paid" | "Pending" | "Credit Terms",
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
            >
              <option value="Paid">Paid (Prepaid)</option>
              <option value="Credit Terms">Credit Terms (Net 15)</option>
              <option value="Pending">Pending Payment</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Warehouse Dispatch Hub
            </label>
            <select
              value={form.warehouseHub}
              onChange={(e) => setForm({ ...form, warehouseHub: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
            >
              <option value="ILumaa Central Hub - Delhi">ILumaa Central Hub - Delhi</option>
              <option value="South Fulfillment Node - BLR">South Fulfillment Node - BLR</option>
              <option value="West Distribution Depot - BOM">West Distribution Depot - BOM</option>
            </select>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/40 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
            <ShoppingCart size={16} className="text-[#004AC6]" />
            <span>Estimated Invoice Value</span>
          </div>
          <span className="text-base font-extrabold text-[#004AC6] dark:text-blue-400">
            {formatCurrency(estimatedTotal)}
          </span>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={createOrder.isPending}
            className="px-5 py-2 rounded-xl bg-[#004AC6] hover:bg-blue-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            {createOrder.isPending ? "Creating..." : "Confirm Dispatch Order"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
