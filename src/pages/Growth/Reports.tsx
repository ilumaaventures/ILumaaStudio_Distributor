import { useState } from "react";
import { Boxes, Download, FileBarChart, Receipt, ShoppingCart } from "lucide-react";
import toast from "react-hot-toast";
import PageHeader from "../../components/common/PageHeader";
import {
  useInventoryQuery,
  useOrdersQuery,
  useTransactionsQuery,
} from "../../hooks/queries/useDistributorQueries";
import { exportToCsv, formatCurrency } from "../../utils/formatters";

export default function Reports() {
  const { data: orders = [] } = useOrdersQuery();
  const { data: inventory = [] } = useInventoryQuery();
  const { data: transactions = [] } = useTransactionsQuery();
  const [selectedReport, setSelectedReport] = useState<"orders" | "inventory" | "finance">(
    "orders",
  );

  const handleDownload = (kind: "orders" | "inventory" | "finance") => {
    if (kind === "orders") {
      exportToCsv(
        "report-wholesale-orders",
        orders.map((o) => ({
          OrderNo: o.orderNumber,
          Retailer: o.retailer,
          City: o.city,
          Units: o.itemsCount,
          Amount: o.totalAmount,
          Status: o.status,
          Payment: o.paymentStatus,
        })),
      );
    } else if (kind === "inventory") {
      exportToCsv(
        "report-inventory-valuation",
        inventory.map((i) => ({
          SKU: i.sku,
          Name: i.name,
          Category: i.category,
          InStock: i.inStock,
          Reserved: i.reserved,
          Valuation: i.inStock * i.unitPrice,
          Status: i.status,
        })),
      );
    } else {
      exportToCsv(
        "report-commission-ledger",
        transactions.map((t) => ({
          Ref: t.referenceId,
          Date: t.date,
          Type: t.type,
          Direction: t.direction,
          Amount: t.amount,
          Status: t.status,
        })),
      );
    }
    toast.success("CSV report downloaded");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={FileBarChart}
        title="Operational Reports & CSV Exports"
        subtitle="Generate audit-ready wholesale dispatch, stock valuation, and commission reports"
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            id: "orders" as const,
            title: "Wholesale Dispatch Report",
            desc: `${orders.length} orders · Total ${formatCurrency(
              orders.reduce((s, o) => s + o.totalAmount, 0),
            )}`,
            icon: ShoppingCart,
          },
          {
            id: "inventory" as const,
            title: "Inventory Valuation Audit",
            desc: `${inventory.length} SKUs · ${inventory.reduce(
              (s, i) => s + i.inStock,
              0,
            )} units`,
            icon: Boxes,
          },
          {
            id: "finance" as const,
            title: "Commission & Payout Ledger",
            desc: `${transactions.length} transactions recorded`,
            icon: Receipt,
          },
        ].map((card) => {
          const Icon = card.icon;
          const isActive = selectedReport === card.id;
          return (
            <div
              key={card.id}
              onClick={() => setSelectedReport(card.id)}
              className={`bg-white dark:bg-slate-900 rounded-2xl border p-5 cursor-pointer transition space-y-3 ${
                isActive
                  ? "border-[#004AC6] ring-2 ring-blue-500/20"
                  : "border-slate-200/80 dark:border-slate-800 hover:border-slate-300"
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-[#004AC6] flex items-center justify-center">
                  <Icon size={19} />
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDownload(card.id);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#004AC6] hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                >
                  <Download size={13} /> Export CSV
                </button>
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {card.title}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">{card.desc}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Preview Panel */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs">
        <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white capitalize">
            {selectedReport} Report Live Preview
          </h2>
          <button
            type="button"
            onClick={() => handleDownload(selectedReport)}
            className="text-xs font-bold text-[#004AC6] hover:underline cursor-pointer"
          >
            Download Current View (.csv)
          </button>
        </div>

        <div className="overflow-x-auto text-xs">
          {selectedReport === "orders" && (
            <table className="w-full text-left">
              <thead className="text-[11px] font-bold uppercase text-slate-400 border-b border-slate-100 dark:border-slate-800">
                <tr>
                  <th className="py-2 pr-4">Order #</th>
                  <th className="py-2 pr-4">Retailer</th>
                  <th className="py-2 pr-4">Units</th>
                  <th className="py-2 pr-4">Amount</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td className="py-2.5 pr-4 font-mono font-bold">{o.orderNumber}</td>
                    <td className="py-2.5 pr-4">{o.retailer}</td>
                    <td className="py-2.5 pr-4">{o.itemsCount}</td>
                    <td className="py-2.5 pr-4 font-bold">{formatCurrency(o.totalAmount)}</td>
                    <td className="py-2.5">{o.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {selectedReport === "inventory" && (
            <table className="w-full text-left">
              <thead className="text-[11px] font-bold uppercase text-slate-400 border-b border-slate-100 dark:border-slate-800">
                <tr>
                  <th className="py-2 pr-4">SKU</th>
                  <th className="py-2 pr-4">Product</th>
                  <th className="py-2 pr-4">In Stock</th>
                  <th className="py-2 pr-4">Valuation</th>
                  <th className="py-2">Health</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {inventory.map((i) => (
                  <tr key={i.id}>
                    <td className="py-2.5 pr-4 font-mono font-bold">{i.sku}</td>
                    <td className="py-2.5 pr-4">{i.name}</td>
                    <td className="py-2.5 pr-4">{i.inStock}</td>
                    <td className="py-2.5 pr-4 font-bold">
                      {formatCurrency(i.inStock * i.unitPrice)}
                    </td>
                    <td className="py-2.5">{i.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {selectedReport === "finance" && (
            <table className="w-full text-left">
              <thead className="text-[11px] font-bold uppercase text-slate-400 border-b border-slate-100 dark:border-slate-800">
                <tr>
                  <th className="py-2 pr-4">Reference</th>
                  <th className="py-2 pr-4">Description</th>
                  <th className="py-2 pr-4">Direction</th>
                  <th className="py-2">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {transactions.map((t) => (
                  <tr key={t.id}>
                    <td className="py-2.5 pr-4 font-mono font-bold">{t.referenceId}</td>
                    <td className="py-2.5 pr-4">{t.description}</td>
                    <td className="py-2.5 pr-4">{t.direction}</td>
                    <td className="py-2.5 font-bold">{formatCurrency(t.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
