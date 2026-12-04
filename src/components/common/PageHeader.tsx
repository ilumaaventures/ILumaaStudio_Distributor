import type { ReactNode } from "react";
import { RefreshCw, type LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";

export interface HeaderAction {
  label: string;
  icon?: LucideIcon;
  onClick?: () => void;
  to?: string;
  disabled?: boolean;
}

interface PageHeaderProps {
  icon?: LucideIcon;
  title: string;
  subtitle?: string;
  count?: number;
  countLabel?: string;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  primaryAction?: HeaderAction;
  secondaryAction?: HeaderAction;
  secondaryActions?: HeaderAction[];
  actions?: ReactNode;
  children?: ReactNode;
}

export default function PageHeader({
  icon: Icon,
  title,
  subtitle,
  count,
  countLabel,
  onRefresh,
  isRefreshing = false,
  primaryAction,
  secondaryAction,
  secondaryActions = [],
  actions,
  children,
}: PageHeaderProps) {
  const allSecondaryActions = [
    ...(secondaryAction ? [secondaryAction] : []),
    ...secondaryActions,
  ];
  const renderActionBtn = (act: HeaderAction, idx: number, isPrimary = false) => {
    const ActIcon = act.icon;
    const baseClasses = isPrimary
      ? "inline-flex items-center gap-1.5 px-4 py-2 bg-[#004AC6] hover:bg-blue-700 active:bg-blue-800 text-white rounded-xl text-xs font-bold transition shadow-xs hover:shadow-sm cursor-pointer disabled:opacity-50 shrink-0"
      : "inline-flex items-center gap-1.5 px-3.5 py-2 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold transition shadow-2xs cursor-pointer disabled:opacity-50 shrink-0";

    if (act.to) {
      return (
        <Link key={idx} to={act.to} className={baseClasses}>
          {ActIcon && <ActIcon size={isPrimary ? 15 : 14} />}
          <span>{act.label}</span>
        </Link>
      );
    }

    return (
      <button
        key={idx}
        type="button"
        onClick={act.onClick}
        disabled={act.disabled}
        className={baseClasses}
      >
        {ActIcon && <ActIcon size={isPrimary ? 15 : 14} />}
        <span>{act.label}</span>
      </button>
    );
  };

  return (
    <div className="space-y-3 border-b border-slate-200/80 dark:border-slate-800 pb-5">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3 min-w-0">
          {Icon && (
            <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-[#004AC6] dark:text-blue-400 border border-blue-100/80 dark:border-blue-900/50 flex items-center justify-center shadow-2xs shrink-0">
              <Icon size={21} />
            </div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                {title}
              </h1>
              {count !== undefined && (
                <span className="px-2.5 py-0.5 text-[11px] font-bold rounded-full bg-blue-50 dark:bg-blue-950/40 text-[#004AC6] dark:text-blue-400 border border-blue-100 dark:border-blue-900/40">
                  {count} {countLabel || ""}
                </span>
              )}
            </div>
            {subtitle && (
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap self-end sm:self-auto shrink-0">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold transition shadow-2xs cursor-pointer disabled:opacity-50 shrink-0"
              title="Refresh Data"
            >
              <RefreshCw
                size={14}
                className={
                  isRefreshing
                    ? "animate-spin text-[#004AC6] dark:text-blue-400"
                    : "text-slate-400"
                }
              />
              <span>Refresh</span>
            </button>
          )}

          {allSecondaryActions.map((act, i) => renderActionBtn(act, i, false))}
          {actions}
          {primaryAction && renderActionBtn(primaryAction, 999, true)}
        </div>
      </div>

      {children}
    </div>
  );
}
