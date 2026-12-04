const STATUS_CONFIGS: Record<
  string,
  { bg: string; text: string; border: string; dot: string; label?: string }
> = {
  active: { bg: "bg-emerald-50 dark:bg-emerald-950/40", text: "text-emerald-700 dark:text-emerald-400", border: "border-emerald-200 dark:border-emerald-800/60", dot: "bg-emerald-500", label: "Active" },
  approved: { bg: "bg-emerald-50 dark:bg-emerald-950/40", text: "text-emerald-700 dark:text-emerald-400", border: "border-emerald-200 dark:border-emerald-800/60", dot: "bg-emerald-500", label: "Approved" },
  completed: { bg: "bg-emerald-50 dark:bg-emerald-950/40", text: "text-emerald-700 dark:text-emerald-400", border: "border-emerald-200 dark:border-emerald-800/60", dot: "bg-emerald-500", label: "Completed" },
  converted: { bg: "bg-emerald-50 dark:bg-emerald-950/40", text: "text-emerald-700 dark:text-emerald-400", border: "border-emerald-200 dark:border-emerald-800/60", dot: "bg-emerald-500", label: "Converted" },
  delivered: { bg: "bg-emerald-50 dark:bg-emerald-950/40", text: "text-emerald-700 dark:text-emerald-400", border: "border-emerald-200 dark:border-emerald-800/60", dot: "bg-emerald-500", label: "Delivered" },
  paid: { bg: "bg-emerald-50 dark:bg-emerald-950/40", text: "text-emerald-700 dark:text-emerald-400", border: "border-emerald-200 dark:border-emerald-800/60", dot: "bg-emerald-500", label: "Paid" },
  settled: { bg: "bg-emerald-50 dark:bg-emerald-950/40", text: "text-emerald-700 dark:text-emerald-400", border: "border-emerald-200 dark:border-emerald-800/60", dot: "bg-emerald-500", label: "Settled" },
  in_stock: { bg: "bg-emerald-50 dark:bg-emerald-950/40", text: "text-emerald-700 dark:text-emerald-400", border: "border-emerald-200 dark:border-emerald-800/60", dot: "bg-emerald-500", label: "In Stock" },
  verified: { bg: "bg-emerald-50 dark:bg-emerald-950/40", text: "text-emerald-700 dark:text-emerald-400", border: "border-emerald-200 dark:border-emerald-800/60", dot: "bg-emerald-500", label: "Verified" },

  processing: { bg: "bg-blue-50 dark:bg-blue-950/40", text: "text-blue-700 dark:text-blue-400", border: "border-blue-200 dark:border-blue-800/60", dot: "bg-blue-500", label: "Processing" },
  registered: { bg: "bg-blue-50 dark:bg-blue-950/40", text: "text-blue-700 dark:text-blue-400", border: "border-blue-200 dark:border-blue-800/60", dot: "bg-blue-500", label: "Registered" },
  manifested: { bg: "bg-blue-50 dark:bg-blue-950/40", text: "text-blue-700 dark:text-blue-400", border: "border-blue-200 dark:border-blue-800/60", dot: "bg-blue-500", label: "Manifested" },
  picked_up: { bg: "bg-indigo-50 dark:bg-indigo-950/40", text: "text-indigo-700 dark:text-indigo-400", border: "border-indigo-200 dark:border-indigo-800/60", dot: "bg-indigo-500", label: "Picked Up" },
  out_for_delivery: { bg: "bg-teal-50 dark:bg-teal-950/40", text: "text-teal-700 dark:text-teal-400", border: "border-teal-200 dark:border-teal-800/60", dot: "bg-teal-500", label: "Out for Delivery" },
  credit_terms: { bg: "bg-indigo-50 dark:bg-indigo-950/40", text: "text-indigo-700 dark:text-indigo-400", border: "border-indigo-200 dark:border-indigo-800/60", dot: "bg-indigo-500", label: "Credit Terms" },

  pending: { bg: "bg-amber-50 dark:bg-amber-950/40", text: "text-amber-700 dark:text-amber-400", border: "border-amber-200 dark:border-amber-800/60", dot: "bg-amber-500", label: "Pending" },
  in_transit: { bg: "bg-amber-50 dark:bg-amber-950/40", text: "text-amber-700 dark:text-amber-400", border: "border-amber-200 dark:border-amber-800/60", dot: "bg-amber-500", label: "In Transit" },
  invited: { bg: "bg-amber-50 dark:bg-amber-950/40", text: "text-amber-700 dark:text-amber-400", border: "border-amber-200 dark:border-amber-800/60", dot: "bg-amber-500", label: "Invited" },
  low_stock: { bg: "bg-amber-50 dark:bg-amber-950/40", text: "text-amber-700 dark:text-amber-400", border: "border-amber-200 dark:border-amber-800/60", dot: "bg-amber-500", label: "Low Stock" },

  inactive: { bg: "bg-slate-100 dark:bg-slate-800", text: "text-slate-600 dark:text-slate-300", border: "border-slate-200 dark:border-slate-700", dot: "bg-slate-400", label: "Inactive" },
  cancelled: { bg: "bg-rose-50 dark:bg-rose-950/40", text: "text-rose-700 dark:text-rose-400", border: "border-rose-200 dark:border-rose-800/60", dot: "bg-rose-500", label: "Cancelled" },
  delayed: { bg: "bg-rose-50 dark:bg-rose-950/40", text: "text-rose-700 dark:text-rose-400", border: "border-rose-200 dark:border-rose-800/60", dot: "bg-rose-500", label: "Delayed" },
  suspended: { bg: "bg-rose-50 dark:bg-rose-950/40", text: "text-rose-700 dark:text-rose-400", border: "border-rose-200 dark:border-rose-800/60", dot: "bg-rose-500", label: "Suspended" },
  out_of_stock: { bg: "bg-rose-50 dark:bg-rose-950/40", text: "text-rose-700 dark:text-rose-400", border: "border-rose-200 dark:border-rose-800/60", dot: "bg-rose-500", label: "Out of Stock" },
  failed: { bg: "bg-rose-50 dark:bg-rose-950/40", text: "text-rose-700 dark:text-rose-400", border: "border-rose-200 dark:border-rose-800/60", dot: "bg-rose-500", label: "Failed" },
};

interface StatusBadgeProps {
  status?: string;
  label?: string;
  showDot?: boolean;
}

export default function StatusBadge({ status, label, showDot = true }: StatusBadgeProps) {
  if (!status && !label) return null;

  const key = String(status || label || "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "_");

  const config = STATUS_CONFIGS[key] || {
    bg: "bg-slate-100 dark:bg-slate-800",
    text: "text-slate-700 dark:text-slate-300",
    border: "border-slate-200 dark:border-slate-700",
    dot: "bg-slate-400",
    label: label || status,
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${config.bg} ${config.text} ${config.border} shadow-2xs whitespace-nowrap`}
    >
      {showDot && <span className={`w-1.5 h-1.5 rounded-full ${config.dot} shrink-0`} />}
      <span>{label || config.label || status}</span>
    </span>
  );
}
