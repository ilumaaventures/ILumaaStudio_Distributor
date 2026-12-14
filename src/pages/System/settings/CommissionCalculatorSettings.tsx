import { useMemo, useState } from "react";
import { Layers, Percent, RotateCcw, Sparkles, TrendingUp } from "lucide-react";
import { useMlmSummaryQuery } from "../../../hooks/queries/useDistributorQueries";
import { formatCurrency } from "../../../utils/formatters";

interface TierBreakdownRow {
  level: number;
  label: string;
  role: string;
  poolSharePct: number;
  effectiveOrderPct: number;
  payout: number;
}

const POOL_PRESETS = [2, 5, 8, 10, 15];

export default function CommissionCalculatorSettings() {
  const { data: mlmSummary } = useMlmSummaryQuery();

  const allowedLevels = Math.max(
    1,
    Math.floor(
      mlmSummary?.config?.allowedPoolLevels ||
        (mlmSummary?.config?.levelConfig?.enabled
          ? mlmSummary.config.levelConfig.maxLevels
          : mlmSummary?.config?.generationConfig?.enabled
            ? mlmSummary.config.generationConfig.maxGenerations
            : 3) ||
        3,
    ),
  );
  const decayFactor = Math.max(
    0.05,
    Math.min(1, Number(mlmSummary?.config?.poolDecayRatio ?? 0.8)),
  );

  const [unitPrice, setUnitPrice] = useState<number>(10000);
  const [quantity, setQuantity] = useState<number>(1);
  const [poolPct, setPoolPct] = useState<number>(10);
  const [myLevel, setMyLevel] = useState<number>(1);

  const safeMyLevel = Math.min(Math.max(1, myLevel), allowedLevels);
  const totalAmount = Math.max(0, unitPrice) * Math.max(1, quantity);

  const calculation = useMemo(() => {
    const pool = (totalAmount * Math.max(0, poolPct)) / 100;
    const weights: number[] = [];
    for (let i = 1; i <= allowedLevels; i += 1) {
      weights.push(Math.pow(decayFactor, i - 1));
    }
    const totalWeight = weights.reduce((acc, w) => acc + w, 0) || 1;

    const rows: TierBreakdownRow[] = weights.map((w, idx) => {
      const level = idx + 1;
      const shareRatio = w / totalWeight;
      const payout = pool * shareRatio;
      const effectiveOrderPct =
        totalAmount > 0 ? (payout / totalAmount) * 100 : 0;
      return {
        level,
        label: `L${level}`,
        role:
          level === 1
            ? "Direct Recommender (You)"
            : level === 2
              ? "Direct Upline Sponsor"
              : `Upline Tier ${level}`,
        poolSharePct: shareRatio * 100,
        effectiveOrderPct,
        payout,
      };
    });

    const myRow = rows[safeMyLevel - 1] || rows[0];
    return { pool, rows, myRow };
  }, [totalAmount, poolPct, allowedLevels, decayFactor, safeMyLevel]);

  const handleReset = () => {
    setUnitPrice(10000);
    setQuantity(1);
    setPoolPct(10);
    setMyLevel(1);
  };

  return (
    <div className="space-y-6">
      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Input Controls */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Sale &amp; Commission Inputs
            </h3>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 cursor-pointer"
            >
              <RotateCcw size={12} />
              Reset
            </button>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              Product / Order Price (₹)
            </label>
            <input
              type="number"
              min={0}
              value={unitPrice}
              onChange={(e) =>
                setUnitPrice(Math.max(0, Number(e.target.value) || 0))
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-[#004AC6]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Quantity
              </label>
              <input
                type="number"
                min={1}
                value={quantity}
                onChange={(e) =>
                  setQuantity(
                    Math.max(1, Math.floor(Number(e.target.value) || 1)),
                  )
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-[#004AC6]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Product Commission (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                step={0.5}
                value={poolPct}
                onChange={(e) =>
                  setPoolPct(
                    Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                  )
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-[#004AC6]"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {POOL_PRESETS.map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() => setPoolPct(pct)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                  poolPct === pct
                    ? "bg-emerald-600 text-white border-emerald-600"
                    : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                }`}
              >
                {pct}%
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              Your Position in Sale
            </label>
            <select
              value={safeMyLevel}
              onChange={(e) => setMyLevel(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-[#004AC6]"
            >
              {calculation.rows.map((r) => (
                <option key={r.level} value={r.level}>
                  {r.label} — {r.role}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Right: KPI Summary & Tier Breakdown */}
        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-[10px] font-bold uppercase">
                  Order Value
                </span>
                <Layers size={14} className="text-indigo-600" />
              </div>
              <p className="text-xl font-black text-slate-900 dark:text-white mt-1">
                {formatCurrency(totalAmount)}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {quantity} unit{quantity === 1 ? "" : "s"} ×{" "}
                {formatCurrency(unitPrice)}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-[10px] font-bold uppercase">
                  Total Commission Pool
                </span>
                <Percent size={14} className="text-blue-600" />
              </div>
              <p className="text-xl font-black text-[#004AC6] dark:text-blue-400 mt-1">
                {formatCurrency(calculation.pool)}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {poolPct}% allocated across L1–L{allowedLevels}
              </p>
            </div>

            <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/50 dark:bg-emerald-950/20 p-4">
              <div className="flex items-center justify-between text-emerald-600">
                <span className="text-[10px] font-bold uppercase">
                  Your {calculation.myRow.label} Earning
                </span>
                <Sparkles size={14} />
              </div>
              <p className="text-xl font-black text-emerald-700 dark:text-emerald-400 mt-1">
                {formatCurrency(calculation.myRow.payout)}
              </p>
              <p className="text-[11px] text-emerald-700/80 dark:text-emerald-300/80 mt-0.5">
                {calculation.myRow.effectiveOrderPct.toFixed(2)}% effective
                order rate
              </p>
            </div>
          </div>

          {/* Tier Breakdown Table */}
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <TrendingUp size={14} className="text-[#004AC6]" />
                Tier-Wise Commission Breakdown (L1–L{allowedLevels})
              </h3>
              <span className="text-[11px] font-semibold text-slate-400">
                Eligible on Product Recommendations
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-950/60 text-[10px] uppercase text-slate-500 font-bold border-b border-slate-100 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-2.5">Commission Tier</th>
                    <th className="px-4 py-2.5">Pool Share</th>
                    <th className="px-4 py-2.5 text-right">Effective Rate</th>
                    <th className="px-4 py-2.5 text-right">Estimated Payout</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {calculation.rows.map((row) => {
                    const isMe = row.level === safeMyLevel;
                    return (
                      <tr
                        key={row.level}
                        className={
                          isMe
                            ? "bg-emerald-50/70 dark:bg-emerald-950/30"
                            : "hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                        }
                      >
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold ${
                                isMe
                                  ? "bg-emerald-600 text-white"
                                  : "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300"
                              }`}
                            >
                              {row.label}
                            </span>
                            <span className="font-semibold text-slate-800 dark:text-slate-200">
                              {row.role}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2 min-w-[140px]">
                            <div className="flex-1 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                              <div
                                style={{
                                  width: `${Math.min(100, row.poolSharePct)}%`,
                                }}
                                className={`h-full rounded-full ${
                                  isMe ? "bg-emerald-600" : "bg-[#004AC6]"
                                }`}
                              />
                            </div>
                            <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 w-11 text-right">
                              {row.poolSharePct.toFixed(1)}%
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold text-slate-700 dark:text-slate-300">
                          {row.effectiveOrderPct.toFixed(2)}%
                        </td>
                        <td className="px-4 py-2.5 text-right font-extrabold text-emerald-700 dark:text-emerald-400">
                          {formatCurrency(row.payout)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
