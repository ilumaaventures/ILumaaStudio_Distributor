import { CheckCircle2, Lock, Trophy } from "lucide-react";
import PageHeader from "../../components/common/PageHeader";
import StatusBadge from "../../components/common/StatusBadge";
import { useRanksQuery } from "../../hooks/queries/useDistributorQueries";
import { formatCurrency } from "../../utils/formatters";

export default function RanksRewards() {
  const { data: ranks = [], refetch, isFetching } = useRanksQuery();

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Trophy}
        title="Distributor Ranks & Milestone Rewards"
        subtitle="Unlock higher wholesale margins, multi-level override rates, and leadership pools"
        onRefresh={() => refetch()}
        isRefreshing={isFetching}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {ranks.map((tier) => (
          <div
            key={tier.id}
            className={`bg-white dark:bg-slate-900 rounded-2xl border p-5 shadow-2xs flex flex-col justify-between space-y-4 ${
              tier.isCurrent
                ? "border-[#004AC6] ring-2 ring-blue-500/20"
                : "border-slate-200/80 dark:border-slate-800"
            }`}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      tier.unlocked
                        ? "bg-blue-50 dark:bg-blue-950/50 text-[#004AC6]"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-400"
                    }`}
                  >
                    {tier.unlocked ? <Trophy size={19} /> : <Lock size={18} />}
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                      {tier.name}
                    </h3>
                    <p className="text-[11px] font-bold text-[#004AC6] dark:text-blue-400">
                      {tier.commissionRate}
                    </p>
                  </div>
                </div>

                {tier.isCurrent ? (
                  <StatusBadge status="Active" label="Current Rank" />
                ) : tier.unlocked ? (
                  <StatusBadge status="Completed" label="Unlocked" />
                ) : (
                  <StatusBadge status="Inactive" label="Locked" />
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs">
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-400">
                    Min Group Vol
                  </p>
                  <p className="font-extrabold text-slate-900 dark:text-white">
                    {formatCurrency(tier.minGroupVolume)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-400">
                    Rank Bonus
                  </p>
                  <p className="font-extrabold text-emerald-600">
                    {formatCurrency(tier.rewardBonus)}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-[10px] font-bold uppercase text-slate-400">
                  Included Perks
                </p>
                {tier.perks.map((perk) => (
                  <p
                    key={perk}
                    className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2"
                  >
                    <CheckCircle2
                      size={13}
                      className={
                        tier.unlocked ? "text-emerald-500 shrink-0" : "text-slate-300 shrink-0"
                      }
                    />
                    <span>{perk}</span>
                  </p>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
              <span>Min Personal Vol: {formatCurrency(tier.minPersonalVolume)}</span>
              <span>{tier.minDirectPartners}+ Direct Hubs</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
