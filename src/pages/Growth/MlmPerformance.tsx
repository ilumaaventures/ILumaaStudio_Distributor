import { TrendingUp, Award, Target, Users } from "lucide-react";
import PageHeader from "../../components/common/PageHeader";
import StatCard from "../../components/common/StatCard";
import { useMlmPerformanceQuery } from "../../hooks/queries/useDistributorQueries";
import { formatCurrency } from "../../utils/formatters";

export default function MlmPerformance() {
  const { data: perf, refetch, isFetching } = useMlmPerformanceQuery();

  const pvPct = perf
    ? Math.min(100, Math.round((perf.personalVolume / perf.personalTarget) * 100))
    : 0;
  const gvPct = perf
    ? Math.min(100, Math.round((perf.groupVolume / perf.groupTarget) * 100))
    : 0;
  const maxGv = perf?.monthlyVolumeHistory?.length
    ? Math.max(...perf.monthlyVolumeHistory.map((m) => m.gv))
    : 1;

  return (
    <div className="space-y-6">
      <PageHeader
        icon={TrendingUp}
        title="MLM Network Performance"
        subtitle="Track Personal Volume (PV), Group Volume (GV), qualified legs, and rank qualification"
        onRefresh={() => refetch()}
        isRefreshing={isFetching}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Personal Volume (PV)"
          value={formatCurrency(perf?.personalVolume)}
          subtext={`Target: ${formatCurrency(perf?.personalTarget)} (${pvPct}%)`}
          icon={Target}
          color="blue"
        />
        <StatCard
          label="Group Volume (GV)"
          value={formatCurrency(perf?.groupVolume)}
          subtext={`Target: ${formatCurrency(perf?.groupTarget)} (${gvPct}%)`}
          icon={TrendingUp}
          color="emerald"
        />
        <StatCard
          label="Qualified Active Legs"
          value={`${perf?.qualifiedLegs ?? 0} / ${perf?.activeLegs ?? 0}`}
          subtext="100% leg qualification active"
          icon={Users}
          color="indigo"
        />
        <StatCard
          label="Current Rank Tier"
          value={perf?.currentRank || "Platinum"}
          subtext={`Next: ${perf?.nextRank || "Diamond Crown"}`}
          icon={Award}
          color="purple"
        />
      </div>

      {/* Qualification Progress Bars */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs space-y-5">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              6-Month Group Volume (GV) Velocity
            </h2>
            <p className="text-[11px] text-slate-500">
              Combined wholesale turnover across your distributor genealogy
            </p>
          </div>

          <div className="grid grid-cols-6 gap-3 items-end h-44 pt-4">
            {(perf?.monthlyVolumeHistory || []).map((item) => {
              const hPct = Math.max(15, Math.round((item.gv / maxGv) * 100));
              return (
                <div key={item.month} className="flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-[10px] font-bold text-slate-500">
                    ₹{(item.gv / 100000).toFixed(1)}L
                  </span>
                  <div className="w-full max-w-[44px] h-28 bg-slate-100 dark:bg-slate-800 rounded-xl p-1 flex items-end">
                    <div
                      style={{ height: `${hPct}%` }}
                      className="w-full rounded-lg bg-gradient-to-t from-[#004AC6] to-teal-400"
                    />
                  </div>
                  <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                    {item.month}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs space-y-5">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Next Rank Qualification ({perf?.nextRank})
            </h2>
            <p className="text-[11px] text-slate-500">
              Complete remaining PV & GV milestones before cycle close
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="font-semibold">Personal Volume Progress</span>
                <span className="font-extrabold text-[#004AC6]">{pvPct}%</span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  style={{ width: `${pvPct}%` }}
                  className="h-full bg-[#004AC6] rounded-full"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="font-semibold">Group Volume Progress</span>
                <span className="font-extrabold text-emerald-600">{gvPct}%</span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  style={{ width: `${gvPct}%` }}
                  className="h-full bg-emerald-500 rounded-full"
                />
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <p className="text-[11px] font-bold uppercase text-slate-400">
              Commission Revenue Mix
            </p>
            {(perf?.commissionSplit || []).map((split) => (
              <div key={split.source} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: split.color }}
                  />
                  {split.source}
                </span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {formatCurrency(split.amount)} ({split.percentage}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
