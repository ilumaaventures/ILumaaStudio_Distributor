import { Printer, Truck } from "lucide-react";
import Modal from "../common/Modal";
import StatusBadge from "../common/StatusBadge";
import type { DistributorOrder, OrderStatus } from "../../types/distributor";
import { formatCurrency } from "../../utils/formatters";
import { useUpdateOrderStatusMutation } from "../../hooks/queries/useDistributorQueries";

interface OrderDetailsModalProps {
  order: DistributorOrder | null;
  onClose: () => void;
}

const ORDER_STATUSES: OrderStatus[] = [
  "Pending",
  "Processing",
  "In Transit",
  "Delivered",
  "Cancelled",
];

export default function OrderDetailsModal({ order, onClose }: OrderDetailsModalProps) {
  const updateStatus = useUpdateOrderStatusMutation();

  if (!order) return null;

  return (
    <Modal
      open={Boolean(order)}
      onClose={onClose}
      title={`Dispatch Invoice · ${order.orderNumber}`}
      subtitle={`${order.retailer} (${order.city}, ${order.state})`}
      maxWidthClass="max-w-xl"
      footer={
        <>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 cursor-pointer"
          >
            <Printer size={14} />
            <span>Print Invoice</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[#004AC6] hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
          >
            Close
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700">
          <div>
            <p className="text-[10px] font-bold uppercase text-slate-400">Status</p>
            <div className="mt-1">
              <StatusBadge status={order.status} />
            </div>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-slate-400">Payment</p>
            <div className="mt-1">
              <StatusBadge status={order.paymentStatus} />
            </div>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-slate-400">Units</p>
            <p className="text-xs font-extrabold text-slate-900 dark:text-white mt-1">
              {order.itemsCount} pcs
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-slate-400">Amount</p>
            <p className="text-xs font-extrabold text-[#004AC6] dark:text-blue-400 mt-1">
              {formatCurrency(order.totalAmount)}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-xl border border-slate-200/80 dark:border-slate-800">
            <p className="text-[10px] font-bold uppercase text-slate-400 mb-1">
              Retailer Contact
            </p>
            <p className="font-bold text-slate-900 dark:text-white">{order.retailer}</p>
            <p className="text-slate-500 mt-0.5">{order.contact}</p>
            {order.email && <p className="text-slate-500">{order.email}</p>}
          </div>
          <div className="p-3 rounded-xl border border-slate-200/80 dark:border-slate-800">
            <p className="text-[10px] font-bold uppercase text-slate-400 mb-1">
              Origin Warehouse Hub
            </p>
            <p className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Truck size={14} className="text-[#004AC6]" />
              {order.warehouseHub}
            </p>
            <p className="text-slate-500 mt-0.5">Created: {order.date}</p>
          </div>
        </div>

        {order.items && order.items.length > 0 && (
          <div className="border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-[10px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2">SKU / Product</th>
                  <th className="px-3 py-2">Qty</th>
                  <th className="px-3 py-2">Rate</th>
                  <th className="px-3 py-2 text-right">Line Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {order.items.map((line, i) => (
                  <tr key={i}>
                    <td className="px-3 py-2.5">
                      <p className="font-bold text-slate-900 dark:text-white">
                        {line.productName}
                      </p>
                      <p className="font-mono text-[10px] text-slate-400">{line.sku}</p>
                    </td>
                    <td className="px-3 py-2.5 font-semibold">{line.quantity}</td>
                    <td className="px-3 py-2.5">{formatCurrency(line.unitPrice)}</td>
                    <td className="px-3 py-2.5 text-right font-bold">
                      {formatCurrency(line.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div>
          <p className="text-[11px] font-bold text-slate-500 uppercase mb-2">
            Update Fulfillment Stage
          </p>
          <div className="flex flex-wrap gap-2">
            {ORDER_STATUSES.map((st) => (
              <button
                key={st}
                type="button"
                disabled={updateStatus.isPending || order.status === st}
                onClick={() => updateStatus.mutate({ id: order.id, status: st })}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer disabled:opacity-50 ${
                  order.status === st
                    ? "bg-[#004AC6] text-white border-[#004AC6]"
                    : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-[#004AC6]"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}
