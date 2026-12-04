import { useState } from "react";
import { RotateCcw, Trash2 } from "lucide-react";
import PageHeader from "../../components/common/PageHeader";
import ConfirmModal from "../../components/common/ConfirmModal";
import StatusBadge from "../../components/common/StatusBadge";
import {
  useDeleteRecycleItemMutation,
  useRecycleBinQuery,
  useRestoreRecycleItemMutation,
} from "../../hooks/queries/useDistributorQueries";
import type { RecycleBinItem } from "../../types/distributor";

export default function RecycleBin() {
  const { data: items = [], isLoading, refetch, isFetching } = useRecycleBinQuery();
  const restoreMutation = useRestoreRecycleItemMutation();
  const deleteMutation = useDeleteRecycleItemMutation();
  const [deleteTarget, setDeleteTarget] = useState<RecycleBinItem | null>(null);

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Trash2}
        title="Recycle Bin & Archived Records"
        subtitle="Restore accidentally archived orders or SKUs back into active operations, or purge permanently"
        count={items.length}
        countLabel="Archived"
        onRefresh={() => refetch()}
        isRefreshing={isFetching}
      />

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-2xs">
        {isLoading ? (
          <div className="py-16 text-center text-xs text-slate-400">
            Loading archived records...
          </div>
        ) : items.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 mx-auto flex items-center justify-center text-slate-400">
              <Trash2 size={22} />
            </div>
            <p className="text-sm font-bold text-slate-800 dark:text-white">
              Recycle Bin is Empty
            </p>
            <p className="text-xs text-slate-400">
              Archived orders and inventory SKUs will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {items.map((item) => (
              <div
                key={item.id}
                className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <StatusBadge status="Draft" label={item.entityType} showDot={false} />
                    <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                      {item.title}
                    </p>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {item.subtitle} · Deleted on {item.deletedAt} by {item.deletedBy}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={restoreMutation.isPending}
                    onClick={() => restoreMutation.mutate(item.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-[#004AC6] dark:text-blue-400 hover:bg-blue-100 text-xs font-bold cursor-pointer"
                  >
                    <RotateCcw size={13} />
                    <span>Restore</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 hover:bg-rose-100 text-xs font-bold cursor-pointer"
                  >
                    <Trash2 size={13} />
                    <span>Purge</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Permanently Delete Record?"
        description={`"${deleteTarget?.title}" will be permanently removed and cannot be recovered.`}
        confirmLabel="Delete Permanently"
        loading={deleteMutation.isPending}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteMutation.mutateAsync(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}
