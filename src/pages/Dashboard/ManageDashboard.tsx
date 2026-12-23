import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Boxes,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  IndianRupee,
  Link2,
  Network,
  Package,
  Share2,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import { useAppSelector } from "../../redux/store";
import { useDashboardOverview } from "../../hooks/queries/useDistributorQueries";
import type { DistributorDashboardOverview } from "../../api/distributorApi";
import { isDistributorHubActive } from "../../utils/distributorActivation";

type ReportingPeriod = "7d" | "30d" | "this_month" | "last_month";

const PERIOD_LABELS: Record<ReportingPeriod, string> = {
  "7d": "7 Days",
  "30d": "30 Days",
  this_month: "This Month",
  last_month: "Last Month",
};

type RecentOrderItem = DistributorDashboardOverview["recentOrders"][number];

const formatINR = (val: number) => `₹${val.toLocaleString("en-IN")}`;

const ORDER_STATUS_STYLES: Record<RecentOrderItem["status"], string> = {
  Processing: "bg-amber-50 text-amber-700 border-amber-200",
  Shipped: "bg-blue-50 text-blue-700 border-blue-200",
  Delivered: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Cancelled: "bg-slate-100 text-slate-600 border-slate-200",
  Returned: "bg-rose-50 text-rose-700 border-rose-200",
};

export default function ManageDashboard() {
  const navigate = useNavigate();
  const { user } = useAppSelector((state) => state.auth);
  const [onboardingCollapsed, setOnboardingCollapsed] = useState(false);
  const [period, setPeriod] = useState<ReportingPeriod>("30d");
  const [customDateRange, setCustomDateRange] = useState<{
    from: string;
    to: string;
  } | null>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const {
    data: overview,
    isLoading,
    isError,
    refetch,
  } = useDashboardOverview({
    period,
    from: customDateRange?.from || undefined,
    to: customDateRange?.to || undefined,
  });

  const dateRange = customDateRange ??
    overview?.dateRange ?? {
      from: "",
      to: "",
    };

  const distributorName =
    overview?.distributor?.name || user?.name || "Distributor";
  const accountStatus: "Active" | "Pending" | "Suspended" =
    overview?.distributor?.status ||
    (user?.isActive === false
      ? "Suspended"
      : String(user?.kycStatus || "").toUpperCase() === "PENDING"
        ? "Pending"
        : "Active");

  const activeData = useMemo(() => {
    if (!overview) {
      return {
        totalEarnings: 0,
        earningsDelta: "Loading...",
        totalSales: 0,
        salesDelta: "Loading...",
        referralSales: 0,
        referralDelta: "Loading...",
        networkMembers: 0,
        networkDelta: "Loading...",
        availableInventory: 0,
        inventoryNote: "0 active SKUs",
        pendingPayouts: 0,
        payoutNote: "—",
        earningsBreakdown: {
          referralCommission: 0,
          retailProfit: 0,
          networkCommission: 0,
          incentives: 0,
        },
        chartSeries: [
          {
            label: "Wk 1",
            customerSales: 0,
            referralSales: 0,
            stockResale: 0,
            distributorEarnings: 0,
          },
          {
            label: "Wk 2",
            customerSales: 0,
            referralSales: 0,
            stockResale: 0,
            distributorEarnings: 0,
          },
          {
            label: "Wk 3",
            customerSales: 0,
            referralSales: 0,
            stockResale: 0,
            distributorEarnings: 0,
          },
          {
            label: "Wk 4",
            customerSales: 0,
            referralSales: 0,
            stockResale: 0,
            distributorEarnings: 0,
          },
        ],
      };
    }
    return {
      ...overview.kpis,
      earningsBreakdown: overview.earningsBreakdown,
      chartSeries:
        overview.chartSeries.length > 0
          ? overview.chartSeries
          : [
              {
                label: "Current",
                customerSales: 0,
                referralSales: 0,
                stockResale: 0,
                distributorEarnings: 0,
              },
            ],
    };
  }, [overview]);

  const breakdownItems = useMemo(() => {
    const b = activeData.earningsBreakdown;
    const total = Math.max(1, activeData.totalEarnings);
    return [
      {
        label: "Referral Commission",
        amount: b.referralCommission,
        pct: Math.round((b.referralCommission / total) * 100),
        barColor: "bg-[#004AC6]",
      },
      {
        label: "Retail Profit / Resale Margin",
        amount: b.retailProfit,
        pct: Math.round((b.retailProfit / total) * 100),
        barColor: "bg-emerald-600",
      },
      {
        label: "MLM Network Commission",
        amount: b.networkCommission,
        pct: Math.round((b.networkCommission / total) * 100),
        barColor: "bg-indigo-600",
      },
      {
        label: "Incentives & Rewards",
        amount: b.incentives,
        pct: Math.round((b.incentives / total) * 100),
        barColor: "bg-amber-500",
      },
    ];
  }, [activeData]);

  const chartMax = useMemo(() => {
    const maxVal = Math.max(
      ...activeData.chartSeries.map((d) =>
        Math.max(d.customerSales, d.distributorEarnings),
      ),
      1,
    );
    return Math.ceil(maxVal / 50000) * 50000;
  }, [activeData]);

  const yTicks = useMemo(
    () => [
      chartMax,
      Math.round(chartMax * 0.66),
      Math.round(chartMax * 0.33),
      0,
    ],
    [chartMax],
  );

  const chartWidth = 640;
  const chartHeight = 230;
  const padLeft = 56;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 30;
  const plotW = chartWidth - padLeft - padRight;
  const plotH = chartHeight - padTop - padBottom;

  const earningsLinePoints = useMemo(() => {
    const len = activeData.chartSeries.length;
    return activeData.chartSeries
      .map((pt, idx) => {
        const x = padLeft + ((idx + 0.5) / len) * plotW;
        const y = padTop + plotH - (pt.distributorEarnings / chartMax) * plotH;
        return `${x},${y}`;
      })
      .join(" ");
  }, [activeData.chartSeries, chartMax, plotH, plotW]);

  const kpiCards = [
    {
      title: "Total Earnings",
      value: formatINR(activeData.totalEarnings),
      subtitle: "All eligible sources",
      delta: activeData.earningsDelta,
      icon: IndianRupee,
      iconClass: "bg-blue-50 text-[#004AC6] border-blue-100",
    },
    {
      title: "Total Sales",
      value: activeData.totalSales.toLocaleString("en-IN"),
      subtitle: "Customer orders generated",
      delta: activeData.salesDelta,
      icon: ShoppingBag,
      iconClass: "bg-indigo-50 text-indigo-600 border-indigo-100",
    },
    {
      title: "Referral Sales",
      value: activeData.referralSales.toLocaleString("en-IN"),
      subtitle: "Shared product link orders",
      delta: activeData.referralDelta,
      icon: Link2,
      iconClass: "bg-emerald-50 text-emerald-600 border-emerald-100",
    },
    {
      title: "My Network",
      value: activeData.networkMembers.toLocaleString("en-IN"),
      subtitle: "Total distributor members",
      delta: activeData.networkDelta,
      icon: Network,
      iconClass: "bg-violet-50 text-violet-600 border-violet-100",
    },
    {
      title: "Available Inventory",
      value: activeData.availableInventory.toLocaleString("en-IN"),
      subtitle: "Owned stock units",
      delta: activeData.inventoryNote,
      icon: Boxes,
      iconClass: "bg-slate-100 text-slate-700 border-slate-200",
    },
    {
      title: "Pending Payouts",
      value: formatINR(activeData.pendingPayouts),
      subtitle: "Awaiting settlement",
      delta: activeData.payoutNote,
      icon: Wallet,
      iconClass: "bg-amber-50 text-amber-600 border-amber-100",
    },
  ];

  const quickActions = [
    { label: "Browse Products", to: "/products", icon: ShoppingBag },
    { label: "Recommend Products", to: "/products", icon: Share2 },
    { label: "Lock Inventory", to: "/lock-inventory", icon: Boxes },
    { label: "View Orders", to: "/orders", icon: ShoppingCart },
    { label: "Invite Distributor", to: "/referrals", icon: UserPlus },
    { label: "View My Network", to: "/network-tree", icon: Network },
  ];

  return (
    <div className="space-y-6 text-slate-900 dark:text-slate-100">
      {/* 1. Welcome Header */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                Welcome back, {distributorName}
              </h1>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                  accountStatus === "Active"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : accountStatus === "Pending"
                      ? "bg-amber-50 text-amber-700 border-amber-200"
                      : "bg-rose-50 text-rose-700 border-rose-200"
                }`}
              >
                <CheckCircle2 size={11} />
                {accountStatus}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 font-medium">
              Here&apos;s an overview of your distributor business.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Reporting Period Selector */}
            <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-1 text-xs font-semibold">
              {(Object.keys(PERIOD_LABELS) as ReportingPeriod[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setCustomDateRange(null);
                    setPeriod(key);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg transition cursor-pointer ${
                    period === key
                      ? "bg-[#004AC6] text-white shadow-2xs"
                      : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                  }`}
                >
                  {PERIOD_LABELS[key]}
                </button>
              ))}
            </div>

            {/* Date Range Filter */}
            <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs">
              <Calendar size={13} className="text-slate-400 shrink-0" />
              <input
                type="date"
                aria-label="Start date"
                value={dateRange.from}
                onChange={(e) =>
                  setCustomDateRange({ from: e.target.value, to: dateRange.to })
                }
                className="bg-transparent text-slate-700 dark:text-slate-200 font-semibold outline-none text-[11px]"
              />
              <span className="text-slate-400">–</span>
              <input
                type="date"
                aria-label="End date"
                value={dateRange.to}
                onChange={(e) =>
                  setCustomDateRange({
                    from: dateRange.from,
                    to: e.target.value,
                  })
                }
                className="bg-transparent text-slate-700 dark:text-slate-200 font-semibold outline-none text-[11px]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Distributor Setup & Compliance Checklist (Shown when Profile or KYC/Activation is incomplete, modeled after ILumaaDashboard) */}
      {(() => {
        const isProfileDone = Boolean(
          user?.phone &&
            (user?.distributorProfile?.city ||
              user?.distributorProfile?.address ||
              user?.distributorProfile?.warehouseName ||
              user?.businessName),
        );
        const kycLower = String(user?.kycStatus || "").toLowerCase();
        const isKycDone = Boolean(
          kycLower === "verified" || kycLower === "approved",
        );
        const isHubActive = isDistributorHubActive(user);

        if (isProfileDone && isKycDone && isHubActive) {
          return null;
        }

        const completedCount = (isProfileDone ? 1 : 0) + (isKycDone ? 1 : 0);
        const progressPercent = Math.round((completedCount / 2) * 100);

        return (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-amber-200/90 dark:border-amber-900/60 shadow-2xs p-5 transition-all">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-amber-600 text-white flex items-center justify-center font-black shadow-xs shrink-0">
                  <ShieldAlert size={20} />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-black text-slate-900 dark:text-white tracking-tight">
                      Required Distributor Setup &amp; KYC Verification
                    </h3>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                      {completedCount} of 2 Completed ({progressPercent}%)
                    </span>
                  </div>
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
                    Complete your profile and KYC verification to activate Lock Inventory, Product Recommendations, Partner Referrals &amp; Payouts.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setOnboardingCollapsed((p) => !p)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition cursor-pointer self-end sm:self-auto shrink-0"
              >
                <span>{onboardingCollapsed ? "Expand Guide" : "Collapse"}</span>
                {onboardingCollapsed ? (
                  <ChevronDown size={14} />
                ) : (
                  <ChevronUp size={14} />
                )}
              </button>
            </div>

            <div className="mt-4 mb-2">
              <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 rounded-full ${
                    progressPercent >= 50 ? "bg-[#004AC6]" : "bg-amber-500"
                  }`}
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            {!onboardingCollapsed && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                {!isProfileDone && (
                  <div
                    onClick={() => navigate("/profile")}
                    className="p-4 rounded-xl border border-purple-200 dark:border-purple-900/60 bg-purple-50/30 dark:bg-purple-950/20 hover:bg-white dark:hover:bg-slate-800 hover:border-purple-400 hover:shadow-xs transition cursor-pointer group flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="w-8 h-8 rounded-lg bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 flex items-center justify-center font-bold">
                          <Building2 size={16} />
                        </div>
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                          Action Required
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-purple-700 transition">
                        Complete Distributor Profile
                      </h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                        Add your contact phone, warehouse hub name, city, and territory details.
                      </p>
                    </div>
                    <div className="mt-3 pt-2 border-t border-purple-100 dark:border-purple-900/40 flex items-center justify-between text-xs font-bold text-purple-600 dark:text-purple-400">
                      <span>Complete Profile Now</span>
                      <ChevronRight size={14} className="group-hover:translate-x-0.5 transition" />
                    </div>
                  </div>
                )}

                {!isKycDone && (
                  <div
                    onClick={() => navigate("/kyc")}
                    className="p-4 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/30 dark:bg-amber-950/20 hover:bg-white dark:hover:bg-slate-800 hover:border-amber-400 hover:shadow-xs transition cursor-pointer group flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 flex items-center justify-center font-bold">
                          <ShieldCheck size={16} />
                        </div>
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                          {kycLower === "under_review" || kycLower === "submitted"
                            ? "Under Review"
                            : kycLower === "rejected"
                              ? "Rejected — Resubmit"
                              : "Verification Pending"}
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-amber-700 transition">
                        Complete Distributor KYC
                      </h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                        Submit PAN, address proof, GST details (if applicable), and bank payout account.
                      </p>
                    </div>
                    <div className="mt-3 pt-2 border-t border-amber-100 dark:border-amber-900/40 flex items-center justify-between text-xs font-bold text-amber-600 dark:text-amber-400">
                      <span>Verify KYC Now</span>
                      <ChevronRight size={14} className="group-hover:translate-x-0.5 transition" />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })()}

      {isError && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 dark:bg-rose-950/30 dark:border-rose-900 px-4 py-3 flex items-center justify-between gap-3 text-xs text-rose-700 dark:text-rose-300">
          <span>Unable to load live dashboard metrics from the server.</span>
          <button
            type="button"
            onClick={() => refetch()}
            className="px-3 py-1 rounded-lg bg-rose-600 text-white font-bold hover:bg-rose-700 transition cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {isLoading && !overview && (
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 text-xs font-semibold text-slate-500">
          Syncing live distributor metrics...
        </div>
      )}

      {/* 2. Business Overview – 6 KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-2xs flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-bold text-slate-500">
                  {card.title}
                </span>
                <div
                  className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${card.iconClass}`}
                >
                  <Icon size={15} />
                </div>
              </div>

              <div>
                <p className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
                  {card.value}
                </p>
              </div>
            </div>
          );
        })}
      </section>

      {/* 3. Business Performance Chart + Earnings Breakdown */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Business Performance */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                Business Performance
              </h2>
              <p className="text-xs text-slate-500">
                Sales revenue channels compared against net distributor earnings
              </p>
            </div>

            <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-1 text-[11px] font-semibold self-start">
              {(Object.keys(PERIOD_LABELS) as ReportingPeriod[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setCustomDateRange(null);
                    setPeriod(key);
                  }}
                  className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                    period === key
                      ? "bg-white dark:bg-slate-900 text-[#004AC6] shadow-2xs font-bold"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {PERIOD_LABELS[key]}
                </button>
              ))}
            </div>
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-4 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#004AC6]" />
              Customer Sales
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-sky-400" />
              Referral Sales
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-slate-300 dark:bg-slate-600" />
              Stock Resale
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-emerald-600" />
              Distributor Earnings
            </span>
          </div>

          {/* Clean SVG Chart */}
          <div className="relative w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              className="w-full min-w-[460px] h-60 select-none"
            >
              {/* Y Grid Lines & Axis Labels */}
              {yTicks.map((tick) => {
                const y = padTop + plotH - (tick / chartMax) * plotH;
                return (
                  <g key={tick}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={chartWidth - padRight}
                      y2={y}
                      stroke="#E2E8F0"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={padLeft - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-slate-400 text-[10px] font-semibold"
                    >
                      {tick === 0 ? "₹0" : `₹${Math.round(tick / 1000)}k`}
                    </text>
                  </g>
                );
              })}

              {/* Revenue Bars */}
              {activeData.chartSeries.map((pt, idx) => {
                const len = activeData.chartSeries.length;
                const groupW = plotW / len;
                const centerX = padLeft + (idx + 0.5) * groupW;
                const barW = Math.min(18, groupW * 0.18);

                const hCust = (pt.customerSales / chartMax) * plotH;
                const hRef = (pt.referralSales / chartMax) * plotH;
                const hResale = (pt.stockResale / chartMax) * plotH;

                return (
                  <g
                    key={pt.label}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={centerX - barW * 1.65}
                      y={padTop + plotH - hCust}
                      width={barW}
                      height={hCust}
                      rx={3}
                      fill="#004AC6"
                      opacity={
                        hoveredIdx === null || hoveredIdx === idx ? 0.92 : 0.45
                      }
                    />
                    <rect
                      x={centerX - barW * 0.5}
                      y={padTop + plotH - hRef}
                      width={barW}
                      height={hRef}
                      rx={3}
                      fill="#38BDF8"
                      opacity={
                        hoveredIdx === null || hoveredIdx === idx ? 0.95 : 0.45
                      }
                    />
                    <rect
                      x={centerX + barW * 0.65}
                      y={padTop + plotH - hResale}
                      width={barW}
                      height={hResale}
                      rx={3}
                      fill="#CBD5E1"
                      opacity={
                        hoveredIdx === null || hoveredIdx === idx ? 0.95 : 0.45
                      }
                    />
                    <text
                      x={centerX}
                      y={chartHeight - 8}
                      textAnchor="middle"
                      className="fill-slate-500 text-[10px] font-bold"
                    >
                      {pt.label}
                    </text>
                  </g>
                );
              })}

              {/* Distributor Earnings Overlay Line */}
              <polyline
                fill="none"
                stroke="#059669"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={earningsLinePoints}
              />
              {activeData.chartSeries.map((pt, idx) => {
                const len = activeData.chartSeries.length;
                const cx = padLeft + ((idx + 0.5) / len) * plotW;
                const cy =
                  padTop + plotH - (pt.distributorEarnings / chartMax) * plotH;
                return (
                  <circle
                    key={`dot-${pt.label}`}
                    cx={cx}
                    cy={cy}
                    r={hoveredIdx === idx ? 5.5 : 4}
                    fill="#FFFFFF"
                    stroke="#059669"
                    strokeWidth="2.5"
                  />
                );
              })}
            </svg>

            {/* Hover Tooltip Strip */}
            {hoveredIdx !== null && activeData.chartSeries[hoveredIdx] && (
              <div className="mt-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 flex flex-wrap items-center justify-between gap-3 text-[11px]">
                <span className="font-extrabold text-slate-900 dark:text-white">
                  {activeData.chartSeries[hoveredIdx].label}
                </span>
                <span>
                  Customer Sales:{" "}
                  <strong>
                    {formatINR(
                      activeData.chartSeries[hoveredIdx].customerSales,
                    )}
                  </strong>
                </span>
                <span>
                  Referral Sales:{" "}
                  <strong>
                    {formatINR(
                      activeData.chartSeries[hoveredIdx].referralSales,
                    )}
                  </strong>
                </span>
                <span>
                  Stock Resale:{" "}
                  <strong>
                    {formatINR(activeData.chartSeries[hoveredIdx].stockResale)}
                  </strong>
                </span>
                <span className="text-emerald-700 dark:text-emerald-400">
                  Net Earnings:{" "}
                  <strong>
                    {formatINR(
                      activeData.chartSeries[hoveredIdx].distributorEarnings,
                    )}
                  </strong>
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Earnings Breakdown */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs flex flex-col justify-between space-y-5">
          <div>
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Earnings Breakdown
                </h2>
                <p className="text-xs text-slate-500">
                  {PERIOD_LABELS[period]} net distribution income
                </p>
              </div>
              <TrendingUp size={18} className="text-[#004AC6]" />
            </div>

            <div className="mt-4 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700">
              <span className="text-[11px] font-semibold text-slate-500">
                Total Earnings
              </span>
              <p className="text-2xl font-black text-slate-900 dark:text-white mt-0.5">
                {formatINR(activeData.totalEarnings)}
              </p>
            </div>

            <div className="mt-5 space-y-4">
              {breakdownItems.map((item) => (
                <div key={item.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {item.label}
                    </span>
                    <span className="font-extrabold text-slate-900 dark:text-white">
                      {formatINR(item.amount)}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${item.barColor}`}
                      style={{ width: `${item.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <Link
            to="/wallet"
            className="inline-flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800 text-xs font-bold text-[#004AC6] hover:underline"
          >
            <span>View Wallet &amp; Payout Statements</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </section>

      {/* 4. Quick Actions */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
            Quick Actions
          </h2>
          <span className="text-[11px] font-medium text-slate-500">
            Jump directly to core workflows
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.label}
                to={action.to}
                className="group flex flex-col items-center justify-center gap-2 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 p-3.5 text-center hover:border-[#004AC6] hover:bg-blue-50/40 dark:hover:bg-blue-950/30 transition"
              >
                <div className="w-9 h-9 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[#004AC6] flex items-center justify-center shadow-2xs group-hover:scale-105 transition-transform">
                  <Icon size={16} />
                </div>
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200 group-hover:text-[#004AC6]">
                  {action.label}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 5. Recent Orders */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              Recent Orders
            </h2>
            <p className="text-xs text-slate-500">
              Latest 5 referral and distributor stock resale orders
            </p>
          </div>
          <Link
            to="/orders"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#004AC6] hover:underline"
          >
            View All Orders <ArrowRight size={13} />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Order ID</th>
                <th className="py-3 px-3">Product</th>
                <th className="py-3 px-3">Customer</th>
                <th className="py-3 px-3">Order Date</th>
                <th className="py-3 px-3">Sales Channel</th>
                <th className="py-3 px-3">Amount</th>
                <th className="py-3 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {(overview?.recentOrders || []).length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-8 text-center text-xs text-slate-400"
                  >
                    No customer orders recorded yet. Share product links or lock
                    stock to start selling.
                  </td>
                </tr>
              ) : (
                (overview?.recentOrders || []).map((ord) => (
                  <tr
                    key={ord.id}
                    className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono font-bold text-[#004AC6] whitespace-nowrap">
                      {ord.id}
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-800 dark:text-slate-200 max-w-[240px] truncate">
                      {ord.product}
                    </td>
                    <td className="py-3 px-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {ord.customer}
                    </td>
                    <td className="py-3 px-3 text-slate-500 whitespace-nowrap">
                      {ord.date}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-[11px] font-bold border ${
                          ord.channel === "Referral Order"
                            ? "bg-blue-50 text-[#004AC6] border-blue-200"
                            : "bg-indigo-50 text-indigo-700 border-indigo-200"
                        }`}
                      >
                        {ord.channel}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-extrabold text-slate-900 dark:text-white whitespace-nowrap">
                      {formatINR(ord.amount)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${ORDER_STATUS_STYLES[ord.status]}`}
                      >
                        {ord.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* 6. Product Recommendation Performance + Inventory Overview */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* My Product Recommendations */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                My Product Recommendations
              </h2>
              <p className="text-xs text-slate-500">
                Link clicks and customer conversions from shared Studio URLs
              </p>
            </div>
            <Link
              to="/products"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#004AC6] hover:underline shrink-0"
            >
              Browse More Products <ArrowRight size={13} />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              {
                label: "Recommended Products",
                val: String(overview?.recommendations.totalRecommended ?? 0),
              },
              {
                label: "Total Link Clicks",
                val: (
                  overview?.recommendations.totalClicks ?? 0
                ).toLocaleString("en-IN"),
              },
              {
                label: "Orders Generated",
                val: (
                  overview?.recommendations.ordersGenerated ?? 0
                ).toLocaleString("en-IN"),
              },
              {
                label: "Conversion Rate",
                val: `${overview?.recommendations.conversionRate ?? 0}%`,
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 p-3"
              >
                <p className="text-[11px] font-semibold text-slate-500">
                  {stat.label}
                </p>
                <p className="text-lg font-black text-slate-900 dark:text-white mt-0.5">
                  {stat.val}
                </p>
              </div>
            ))}
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {(overview?.recommendations.items || []).length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">
                No product recommendation links tracked yet.
              </div>
            ) : (
              (overview?.recommendations.items || []).map((item) => (
                <div
                  key={item.id}
                  className="py-3 first:pt-1 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-11 h-11 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {item.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Marketplace Price:{" "}
                        <strong className="text-slate-700 dark:text-slate-300">
                          {formatINR(item.price)}
                        </strong>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 text-xs shrink-0">
                    <div className="text-right">
                      <span className="block font-bold text-slate-900 dark:text-white">
                        {item.clicks.toLocaleString("en-IN")} clicks
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {item.orders} orders
                      </span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {item.performance}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Inventory Overview */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                Inventory Overview
              </h2>
              <p className="text-xs text-slate-500">
                Owned warehouse stock &amp; replenishment alerts
              </p>
            </div>
            <Link
              to="/lock-inventory"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#004AC6] hover:underline shrink-0"
            >
              View Inventory <ArrowRight size={13} />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {[
              {
                label: "Total Products",
                val: `${overview?.inventory.totalProducts ?? 0} SKUs`,
              },
              {
                label: "Available Stock",
                val: (overview?.inventory.availableStock ?? 0).toLocaleString(
                  "en-IN",
                ),
              },
              {
                label: "Reserved Stock",
                val: (overview?.inventory.reservedStock ?? 0).toLocaleString(
                  "en-IN",
                ),
              },
              {
                label: "Low Stock Items",
                val: `${overview?.inventory.lowStockCount ?? 0} SKUs`,
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 p-3"
              >
                <p className="text-[11px] font-semibold text-slate-500">
                  {stat.label}
                </p>
                <p className="text-lg font-black text-slate-900 dark:text-white mt-0.5">
                  {stat.val}
                </p>
              </div>
            ))}
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-600">
              <AlertTriangle size={12} />
              <span>Low Stock Watchlist</span>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {(overview?.inventory.lowStockProducts || []).length === 0 ? (
                <div className="py-5 text-center text-xs text-slate-400">
                  No low-stock locked items right now.
                </div>
              ) : (
                (overview?.inventory.lowStockProducts || []).map((item) => (
                  <div
                    key={item.id}
                    className="py-2.5 first:pt-1 last:pb-0 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-9 h-9 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                        />
                      ) : (
                        <Package
                          size={16}
                          className="text-slate-400 shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                          {item.name}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Available: <strong>{item.qty} units</strong>
                        </p>
                      </div>
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${
                        item.status === "Critical"
                          ? "bg-rose-50 text-rose-700 border-rose-200"
                          : "bg-amber-50 text-amber-700 border-amber-200"
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 7. Network Overview */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs space-y-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              My Network
            </h2>
            <p className="text-xs text-slate-500">
              Downline distributor hierarchy &amp; recent partner onboarding
            </p>
          </div>
          <Link
            to="/network-tree"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#004AC6] hover:underline shrink-0"
          >
            View Network <ArrowRight size={13} />
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              label: "Total Network Members",
              val: String(overview?.network.totalMembers ?? 0),
              icon: Users,
            },
            {
              label: "Direct Referrals",
              val: String(overview?.network.directReferrals ?? 0),
              icon: UserPlus,
            },
            {
              label: "Active Distributors",
              val: String(overview?.network.activeDistributors ?? 0),
              icon: CheckCircle2,
            },
            {
              label: "Network Growth",
              val: overview?.network.growthPct ?? "0%",
              icon: TrendingUp,
            },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="rounded-xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 p-3.5 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-[11px] font-semibold text-slate-500">
                    {stat.label}
                  </p>
                  <p className="text-xl font-black text-slate-900 dark:text-white mt-0.5">
                    {stat.val}
                  </p>
                </div>
                <Icon size={18} className="text-[#004AC6] shrink-0" />
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Level-wise Distribution */}
          <div className="lg:col-span-6 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Level-Wise Distribution
            </h3>
            <div className="space-y-3">
              {(overview?.network.levels || []).length === 0 ? (
                <p className="text-xs text-slate-400 py-3">
                  No downline levels yet.
                </p>
              ) : (
                (overview?.network.levels || []).map((lvl) => (
                  <div key={lvl.level} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        {lvl.level}
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white">
                        {lvl.members} members ({lvl.active} active)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#004AC6]"
                        style={{ width: `${lvl.pct}%` }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Recent Joining Activity */}
          <div className="lg:col-span-6 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Recent Distributor Joining Activity
            </h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200/70 dark:border-slate-800 px-3.5">
              {(overview?.network.recentJoiners || []).length === 0 ? (
                <p className="py-5 text-center text-xs text-slate-400">
                  No recent partner joinings yet.
                </p>
              ) : (
                (overview?.network.recentJoiners || []).map((joiner) => (
                  <div
                    key={joiner.name}
                    className="py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-blue-50 text-[#004AC6] font-extrabold text-[11px] flex items-center justify-center shrink-0">
                        {joiner.name
                          .split(" ")
                          .map((w) => w[0])
                          .join("")
                          .slice(0, 2)}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 dark:text-white truncate">
                          {joiner.name}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {joiner.level} • {joiner.city} • {joiner.joined}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${
                        joiner.status === "Active"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-amber-50 text-amber-700 border-amber-200"
                      }`}
                    >
                      {joiner.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 8. Recent Transactions */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              Recent Transactions
            </h2>
            <p className="text-xs text-slate-500">
              Latest commissions, resale profits, incentives, and bank payouts
            </p>
          </div>
          <Link
            to="/transactions"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#004AC6] hover:underline"
          >
            View Ledger <ArrowRight size={13} />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Transaction ID</th>
                <th className="py-3 px-3">Description</th>
                <th className="py-3 px-3">Transaction Type</th>
                <th className="py-3 px-3">Date</th>
                <th className="py-3 px-3">Amount</th>
                <th className="py-3 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {(overview?.recentTransactions || []).length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-8 text-center text-xs text-slate-400"
                  >
                    No wallet or payment transactions recorded yet.
                  </td>
                </tr>
              ) : (
                (overview?.recentTransactions || []).map((txn) => (
                  <tr
                    key={txn.id}
                    className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {txn.id}
                    </td>
                    <td className="py-3 px-3 font-medium text-slate-800 dark:text-slate-200 max-w-[280px] truncate">
                      {txn.description}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-semibold">
                        {txn.type}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-500 whitespace-nowrap">
                      {txn.date}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 font-extrabold ${
                          txn.direction === "credit"
                            ? "text-emerald-600"
                            : "text-rose-600"
                        }`}
                      >
                        {txn.direction === "credit" ? (
                          <ArrowUpRight size={13} />
                        ) : (
                          <ArrowDownRight size={13} />
                        )}
                        {txn.direction === "credit" ? "+" : "-"}
                        {formatINR(txn.amount)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                          txn.status === "Credited" || txn.status === "Settled"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-amber-50 text-amber-700 border-amber-200"
                        }`}
                      >
                        {txn.status === "Processing" && <Clock size={10} />}
                        {txn.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
