import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  LayoutDashboard,
  ShoppingBag,
  Boxes,
  Truck,
  IndianRupee,
  AlertTriangle,
  ArrowRight,
  Plus,
  Wallet,
  Network,
  TrendingUp,
  Download,
} from "lucide-react";
import { useAppSelector } from "../../redux/store";
import PageHeader from "../../components/common/PageHeader";
import StatCard from "../../components/common/StatCard";
import StatusBadge from "../../components/common/StatusBadge";
import CreateOrderModal from "../../components/modals/CreateOrderModal";
import {
  useDashboardSummary,
  useInventoryQuery,
  useOrdersQuery,
} from "../../hooks/queries/useDistributorQueries";
import { exportToCsv, formatCurrency, formatNumber } from "../../utils/formatters";

export default function ManageDashboard() {
  const { user } = useAppSelector((state) => state.auth);
  const {
    data: summary,
    isLoading: summaryLoading,
    refetch: refetchSummary,
    isFetching,
  } = useDashboardSummary();
  const { data: orders = [] } = useOrdersQuery();
  const { data: inventory = [] } = useInventoryQuery();

  const [createOrderOpen, setCreateOrderOpen] = useState(false);

  const displayName =
    user?.distributorProfile?.warehouseName ||
    user?.businessProfile?.trade_name ||
    user?.name ||
    "ILUMAA Distributor Hub";

  const recentOrders = useMemo(() => orders.slice(0, 5), [orders]);
  const lowStockItems = useMemo(
    () => inventory.filter((i) => i.status !== "In Stock").slice(0, 4),
    [inventory],
  );

  const maxRevenue = useMemo(() => {
    if (!summary?.monthlyRevenueSeries?.length) return 1;
    return Math.max(...summary.monthlyRevenueSeries.map((d) => d.revenue));
  }, [summary]);

  const handleExportSummary = () => {
    if (!orders.length) return;
    exportToCsv(
      "distributor-recent-dispatches",
      orders.map((o) => ({
        OrderNumber: o.orderNumber,
        Retailer: o.retailer,
        City: o.city,
        Date: o.date,
        Units: o.itemsCount,
        Amount: o.totalAmount,
        Status: o.status,
        Payment: o.paymentStatus,
      })),
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={LayoutDashboard}
        title="Executive Distribution Dashboard"
        subtitle={`Welcome back, ${displayName} · Live fulfillment, stock & network telemetry`}
        onRefresh={() => refetchSummary()}
        isRefreshing={isFetching}
        secondaryActions={[
          {
            label: "Export CSV",
            icon: Download,
            onClick: handleExportSummary,
          },
        ]}
        primaryAction={{
          label: "New Dispatch Order",
          icon: Plus,
          onClick: () => setCreateOrderOpen(true),
        }}
      />

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Dispatches"
          value={summaryLoading ? "..." : formatNumber(summary?.totalDispatches)}
          trend={summary?.dispatchesChange}
          trendPositive
          subtext="Wholesale & sub-hub orders"
          icon={ShoppingBag}
          color="blue"
        />
        <StatCard
          label="Warehouse Stock"
          value={summaryLoading ? "..." : formatNumber(summary?.warehouseUnits)}
          subtext={`Across ${summary?.activeSkus ?? 0} active SKUs`}
          icon={Boxes}
          color="teal"
        />
        <StatCard
          label="Shipments In Transit"
          value={summaryLoading ? "..." : formatNumber(summary?.shipmentsInTransit)}
          subtext={`${summary?.arrivingToday ?? 0} scheduled today`}
          icon={Truck}
          color="amber"
        />
        <StatCard
          label="Fulfilled Volume"
          value={summaryLoading ? "..." : formatCurrency(summary?.fulfilledVolume)}
          trend={summary?.volumeChange}
          trendPositive
          subtext="Current billing cycle"
          icon={IndianRupee}
          color="emerald"
        />
      </div>

      {/* Quick Operations Row: Wallet + Network + Revenue Velocity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Monthly Revenue Velocity Chart */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <TrendingUp size={16} className="text-[#004AC6]" />
                Monthly Dispatch & Revenue Velocity
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                6-month wholesale turnover across regional nodes
              </p>
            </div>
            <Link
              to="/reports"
              className="text-xs font-bold text-[#004AC6] hover:underline flex items-center gap-1"
            >
              Full Analytics <ArrowRight size={13} />
            </Link>
          </div>

          <div className="grid grid-cols-6 gap-3 items-end h-44 pt-4">
            {(summary?.monthlyRevenueSeries || []).map((point) => {
              const heightPct = Math.max(
                18,
                Math.round((point.revenue / maxRevenue) * 100),
              );
              return (
                <div key={point.label} className="flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                    ₹{Math.round(point.revenue / 1000)}k
                  </span>
                  <div className="w-full max-w-[44px] bg-slate-100 dark:bg-slate-800 rounded-xl h-28 flex items-end overflow-hidden p-1">
                    <div
                      style={{ height: `${heightPct}%` }}
                      className="w-full rounded-lg bg-gradient-to-t from-[#004AC6] to-blue-400 transition-all duration-500"
                    />
                  </div>
                  <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                    {point.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Wallet & Network Snapshot Cards */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 flex items-center justify-center">
                  <Wallet size={18} />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase text-slate-400">
                    Available Wallet
                  </p>
                  <p className="text-lg font-extrabold text-slate-900 dark:text-white">
                    {formatCurrency(summary?.walletBalance ?? 148650)}
                  </p>
                </div>
              </div>
              <Link
                to="/wallet"
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold"
              >
                Withdraw
              </Link>
            </div>
            <p className="text-[11px] text-slate-500">
              Includes direct wholesale margins + MLM override incentives
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-600 flex items-center justify-center">
                  <Network size={18} />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase text-slate-400">
                    Active Downline Network
                  </p>
                  <p className="text-lg font-extrabold text-slate-900 dark:text-white">
                    {summary?.networkSize ?? 24} Partners
                  </p>
                </div>
              </div>
              <Link
                to="/network-tree"
                className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 text-[11px] font-bold"
              >
                View Tree
              </Link>
            </div>
            <p className="text-[11px] text-slate-500">
              Platinum Master Rank · 71% progress toward Diamond Crown
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Grid: Recent Orders & Low Stock Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-2xs">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Recent Dispatch Orders
              </h2>
              <p className="text-[11px] text-slate-500">
                Latest wholesale orders queued for warehouse fulfillment
              </p>
            </div>
            <Link
              to="/orders"
              className="text-xs font-bold text-[#004AC6] hover:underline flex items-center gap-1"
            >
              Manage All <ArrowRight size={13} />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-50/80 dark:bg-slate-950/50 border-b border-slate-100 dark:border-slate-800">
                <tr className="text-[11px] font-bold uppercase text-slate-500">
                  <th className="px-4 py-3">Order ID</th>
                  <th className="px-4 py-3">Retailer</th>
                  <th className="px-4 py-3">Units</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {recentOrders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-mono font-bold text-[#004AC6] dark:text-blue-400">
                      {ord.orderNumber}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900 dark:text-white">
                        {ord.retailer}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {ord.city}, {ord.state}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-semibold">{ord.itemsCount}</td>
                    <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">
                      {formatCurrency(ord.totalAmount)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={ord.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <AlertTriangle size={17} className="text-amber-500" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Low Stock Warnings
                </h2>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                {lowStockItems.length} Alerts
              </span>
            </div>

            <div className="space-y-3">
              {lowStockItems.map((item) => {
                const pct = Math.min(
                  100,
                  Math.round((item.inStock / item.threshold) * 100),
                );
                return (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                        {item.name}
                      </p>
                      <StatusBadge status={item.status} showDot={false} />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span className="font-mono">{item.sku}</span>
                      <span>
                        <strong className="text-slate-800 dark:text-white">
                          {item.inStock}
                        </strong>{" "}
                        / {item.threshold} min
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                      <div
                        style={{ width: `${pct}%` }}
                        className={`h-full rounded-full ${
                          item.inStock === 0 ? "bg-rose-500" : "bg-amber-500"
                        }`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <Link
            to="/inventory"
            className="mt-4 w-full py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-center text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
          >
            Replenish Warehouse Stock
          </Link>
        </div>
      </div>

      <CreateOrderModal
        open={createOrderOpen}
        onClose={() => setCreateOrderOpen(false)}
      />
    </div>
  );
}
