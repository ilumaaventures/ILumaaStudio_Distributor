import { useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  Clock,
  IndianRupee,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { Link } from "react-router-dom";
import PageHeader from "../../components/common/PageHeader";
import StatCard from "../../components/common/StatCard";
import StatusBadge from "../../components/common/StatusBadge";
import { PayoutRequestModal } from "../../components/modals/OperationsModals";
import {
  useTransactionsQuery,
  useWalletQuery,
} from "../../hooks/queries/useDistributorQueries";
import { formatCurrency } from "../../utils/formatters";

export default function WalletEarnings() {
  const { data: wallet, refetch, isFetching } = useWalletQuery();
  const { data: transactions = [] } = useTransactionsQuery();
  const [payoutOpen, setPayoutOpen] = useState(false);

  const recentTxns = transactions.slice(0, 4);

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Wallet}
        title="Wallet & Commission Earnings"
        subtitle="Manage withdrawable settlements, MLM override commissions, and verified bank payouts"
        onRefresh={() => refetch()}
        isRefreshing={isFetching}
        primaryAction={{
          label: "Request Payout",
          icon: ArrowUpRight,
          onClick: () => setPayoutOpen(true),
        }}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Available Balance"
          value={formatCurrency(wallet?.availableBalance)}
          icon={Wallet}
          color="emerald"
          subtext="Ready for NEFT/IMPS withdrawal"
        />
        <StatCard
          label="Pending Clearance"
          value={formatCurrency(wallet?.pendingClearance)}
          icon={Clock}
          color="amber"
          subtext="Clears on delivery POD"
        />
        <StatCard
          label="This Month Earnings"
          value={formatCurrency(wallet?.thisMonthEarnings)}
          icon={IndianRupee}
          color="blue"
        />
        <StatCard
          label="Lifetime Earnings"
          value={formatCurrency(wallet?.lifetimeEarnings)}
          icon={ShieldCheck}
          color="purple"
          subtext={`Total Disbursed: ${formatCurrency(wallet?.totalWithdrawn)}`}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Earnings Breakdown */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Monthly Earnings Breakdown
          </h2>

          <div className="space-y-3">
            {(() => {
              const commAmt = wallet?.commissionEarned ?? wallet?.directCommission ?? 0;
              const resaleAmt = wallet?.resaleEarnings ?? wallet?.networkBonus ?? 0;
              const lockInvestedAmt = wallet?.totalLockInvested ?? 0;
              const totalBase = Math.max(1, commAmt + resaleAmt);
              return [
                {
                  label: "Recommendation Commission Earnings",
                  amount: commAmt,
                  pct: Math.round((commAmt / totalBase) * 100),
                  barColor: "bg-[#004AC6]",
                },
                {
                  label: `Product Resell Orders (${wallet?.resaleOrdersCount ?? 0} orders)`,
                  amount: resaleAmt,
                  pct: Math.round((resaleAmt / totalBase) * 100),
                  barColor: "bg-teal-500",
                },
                {
                  label: "Locked Inventory Investment",
                  amount: lockInvestedAmt,
                  pct: 100,
                  barColor: "bg-amber-500",
                },
              ];
            })().map((row) => (
              <div key={row.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    {row.label}
                  </span>
                  <span className="font-extrabold text-slate-900 dark:text-white">
                    {formatCurrency(row.amount)} ({row.pct}%)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    style={{ width: `${row.pct}%` }}
                    className={`h-full rounded-full ${row.barColor}`}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Settlement Bank Account */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Building2 size={17} className="text-[#004AC6]" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Primary Settlement Account
                </h2>
              </div>
              <StatusBadge status="Verified" />
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700 space-y-2 text-xs">
              <p className="font-extrabold text-slate-900 dark:text-white">
                {wallet?.bankAccount.bankName}
              </p>
              <p className="font-mono text-slate-600 dark:text-slate-300">
                A/C: {wallet?.bankAccount.accountNumberMasked}
              </p>
              <div className="flex justify-between text-[11px] text-slate-500 pt-1">
                <span>IFSC: {wallet?.bankAccount.ifsc}</span>
                <span>{wallet?.bankAccount.holderName}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setPayoutOpen(true)}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer transition"
          >
            Withdraw Funds to Bank
          </button>
        </div>
      </div>

      {/* Recent Wallet Activity */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-2xs">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Recent Wallet Activity
          </h2>
          <Link
            to="/transactions"
            className="text-xs font-bold text-[#004AC6] hover:underline"
          >
            View Full Ledger →
          </Link>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {recentTxns.length === 0 ? (
            <div className="px-5 py-10 text-center text-xs text-slate-400">
              No wallet or payout activity recorded yet.
            </div>
          ) : (
            recentTxns.map((txn) => (
            <div
              key={txn.id}
              className="px-5 py-3.5 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    txn.direction === "Credit"
                      ? "bg-emerald-50 text-emerald-600"
                      : "bg-rose-50 text-rose-600"
                  }`}
                >
                  {txn.direction === "Credit" ? (
                    <ArrowDownLeft size={16} />
                  ) : (
                    <ArrowUpRight size={16} />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {txn.description}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {txn.referenceId} · {txn.date}
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <p
                  className={`text-xs font-extrabold ${
                    txn.direction === "Credit"
                      ? "text-emerald-600"
                      : "text-rose-600"
                  }`}
                >
                  {txn.direction === "Credit" ? "+" : "-"}
                  {formatCurrency(txn.amount)}
                </p>
                <StatusBadge status={txn.status} showDot={false} />
              </div>
            </div>
            ))
          )}
        </div>
      </div>

      <PayoutRequestModal
        open={payoutOpen}
        onClose={() => setPayoutOpen(false)}
        availableBalance={wallet?.availableBalance ?? 0}
      />
    </div>
  );
}
