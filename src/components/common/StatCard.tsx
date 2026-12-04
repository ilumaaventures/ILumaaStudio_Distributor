import type { LucideIcon } from "lucide-react";

const COLOR_MAP = {
  blue: {
    bg: "bg-blue-50/70 dark:bg-blue-950/40",
    text: "text-[#004AC6] dark:text-blue-400",
    border: "border-blue-100 dark:border-blue-900/50",
    activeRing: "ring-2 ring-blue-500/40 bg-blue-50/80 dark:bg-blue-950/60",
  },
  teal: {
    bg: "bg-teal-50/70 dark:bg-teal-950/40",
    text: "text-teal-600 dark:text-teal-400",
    border: "border-teal-100 dark:border-teal-900/50",
    activeRing: "ring-2 ring-teal-500/40 bg-teal-50/80 dark:bg-teal-950/60",
  },
  emerald: {
    bg: "bg-emerald-50/70 dark:bg-emerald-950/40",
    text: "text-emerald-600 dark:text-emerald-400",
    border: "border-emerald-100 dark:border-emerald-900/50",
    activeRing: "ring-2 ring-emerald-500/40 bg-emerald-50/80 dark:bg-emerald-950/60",
  },
  amber: {
    bg: "bg-amber-50/70 dark:bg-amber-950/40",
    text: "text-amber-600 dark:text-amber-400",
    border: "border-amber-100 dark:border-amber-900/50",
    activeRing: "ring-2 ring-amber-500/40 bg-amber-50/80 dark:bg-amber-950/60",
  },
  rose: {
    bg: "bg-rose-50/70 dark:bg-rose-950/40",
    text: "text-rose-600 dark:text-rose-400",
    border: "border-rose-100 dark:border-rose-900/50",
    activeRing: "ring-2 ring-rose-500/40 bg-rose-50/80 dark:bg-rose-950/60",
  },
  purple: {
    bg: "bg-purple-50/70 dark:bg-purple-950/40",
    text: "text-purple-600 dark:text-purple-400",
    border: "border-purple-100 dark:border-purple-900/50",
    activeRing: "ring-2 ring-purple-500/40 bg-purple-50/80 dark:bg-purple-950/60",
  },
  indigo: {
    bg: "bg-indigo-50/70 dark:bg-indigo-950/40",
    text: "text-indigo-600 dark:text-indigo-400",
    border: "border-indigo-100 dark:border-indigo-900/50",
    activeRing: "ring-2 ring-indigo-500/40 bg-indigo-50/80 dark:bg-indigo-950/60",
  },
} as const;

export type StatColor = keyof typeof COLOR_MAP;

interface StatCardProps {
  label: string;
  value: string | number;
  icon?: LucideIcon;
  color?: StatColor;
  subtext?: string;
  trend?: string;
  trendPositive?: boolean;
  active?: boolean;
  onClick?: () => void;
}

export default function StatCard({
  label,
  value,
  icon: Icon,
  color = "blue",
  subtext,
  trend,
  trendPositive = true,
  active = false,
  onClick,
}: StatCardProps) {
  const scheme = COLOR_MAP[color] || COLOR_MAP.blue;
  const isClickable = typeof onClick === "function";

  return (
    <div
      onClick={onClick}
      className={`relative bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 transition-all duration-150 ${
        isClickable
          ? "cursor-pointer hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-xs hover:-translate-y-0.5"
          : ""
      } ${active ? scheme.activeRing : "shadow-2xs"}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider truncate">
            {label}
          </p>
          <div className="flex items-baseline gap-2 flex-wrap">
            <p className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-none">
              {value}
            </p>
            {trend && (
              <span
                className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                  trendPositive
                    ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400"
                    : "bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-400"
                }`}
              >
                {trend}
              </span>
            )}
          </div>
          {subtext && (
            <p className="text-[11px] text-slate-400 dark:text-slate-400 font-medium truncate pt-0.5">
              {subtext}
            </p>
          )}
        </div>

        {Icon && (
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center border shrink-0 ${scheme.bg} ${scheme.text} ${scheme.border}`}
          >
            <Icon size={19} />
          </div>
        )}
      </div>
    </div>
  );
}
