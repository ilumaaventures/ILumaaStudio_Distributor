import { useMemo, useState } from "react";
import {
  Archive,
  Boxes,
  Clock3,
  LifeBuoy,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import PageHeader from "../../components/common/PageHeader";
import {
  useDeleteRecycleItemMutation,
  useRecycleBinCountsQuery,
  useRecycleBinQuery,
  useRestoreRecycleItemMutation,
} from "../../hooks/queries/useDistributorQueries";
import type {
  DistributorRecycleBinModule,
  DistributorRecycleBinRecord,
} from "../../api/distributorApi";

const TABS: Array<{
  id: DistributorRecycleBinModule;
  label: string;
  icon: typeof Boxes;
  description: string;
}> = [
  {
    id: "locks",
    label: "Closed Stock Locks",
    icon: Boxes,
    description: "Released, cancelled, or expired stock lock allocations",
  },
  {
    id: "referrals",
    label: "Expired Invites",
    icon: UserPlus,
    description: "Expired partner referral invitations that can be re-invited",
  },
  {
    id: "tickets",
    label: "Archived Tickets",
    icon: LifeBuoy,
    description: "Deleted support tickets that can be restored",
  },
];

const formatDate = (date?: string) => {
  if (!date) return "Recently";
  try {
    return new Date(date).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "Recently";
  }
};

const getRelativeTime = (date?: string) => {
  if (!date) return "Recently";
  const ts = new Date(date).getTime();
  if (Number.isNaN(ts)) return "Recently";
  const diff = Date.now() - ts;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 30) return `${days}d ago`;
  return formatDate(date);
};

function TableSkeleton() {
  return (
    <div className="divide-y divide-slate-100 dark:divide-slate-800">
      {Array.from({ length: 5 }).map((_, idx) => (
        <div
          key={idx}
          className="grid grid-cols-1 md:grid-cols-[minmax(240px,1.5fr)_140px_180px_190px] gap-4 px-6 py-4 animate-pulse items-center"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800" />
            <div className="space-y-2">
              <div className="h-3.5 w-44 rounded bg-slate-100 dark:bg-slate-800" />
              <div className="h-2.5 w-28 rounded bg-slate-100 dark:bg-slate-800" />
            </div>
          </div>
          <div className="h-6 w-20 rounded-full bg-slate-100 dark:bg-slate-800" />
          <div className="space-y-2">
            <div className="h-3 w-28 rounded bg-slate-100 dark:bg-slate-800" />
            <div className="h-2.5 w-20 rounded bg-slate-100 dark:bg-slate-800" />
          </div>
          <div className="flex justify-end gap-2">
            <div className="h-8 w-20 rounded-lg bg-slate-100 dark:bg-slate-800" />
            <div className="h-8 w-24 rounded-lg bg-slate-100 dark:bg-slate-800" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function RecycleBin() {
  const urlTab =
    typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).get("tab")
      : null;

  const [activeTab, setActiveTab] = useState<DistributorRecycleBinModule>(
    urlTab && TABS.some((t) => t.id === urlTab)
      ? (urlTab as DistributorRecycleBinModule)
      : "locks",
  );
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [deleteTarget, setDeleteTarget] =
    useState<DistributorRecycleBinRecord | null>(null);

  const { data: counts } = useRecycleBinCountsQuery();
  const {
    data: items = [],
    isLoading,
    isFetching,
    refetch,
  } = useRecycleBinQuery({ type: activeTab, search: searchQuery });

  const restoreMutation = useRestoreRecycleItemMutation();
  const deleteMutation = useDeleteRecycleItemMutation();

  const currentTab = useMemo(
    () => TABS.find((t) => t.id === activeTab) || TABS[0],
    [activeTab],
  );
  const CurrentIcon = currentTab.icon;

  const totalCount = useMemo(
    () =>
      (counts?.locks || 0) + (counts?.referrals || 0) + (counts?.tickets || 0),
    [counts],
  );

  const handleTabChange = (tabId: DistributorRecycleBinModule) => {
    setActiveTab(tabId);
    setSearchInput("");
    setSearchQuery("");
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", tabId);
      window.history.replaceState({}, "", url.toString());
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchQuery(searchInput.trim());
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Trash2}
        title="Recycle Bin & Archived Records"
        subtitle="Manage closed stock locks, restore expired partner invites, or permanently clean archived records"
        count={totalCount}
        countLabel="Archived"
        onRefresh={() => refetch()}
        isRefreshing={isFetching}
      />

      {/* Module Tabs (ILumaaDashboard Pattern) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          const tabCount = counts?.[tab.id] ?? 0;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabChange(tab.id)}
              className={`text-left rounded-2xl border p-4 transition cursor-pointer ${
                isActive
                  ? "bg-[#004AC6] text-white border-[#004AC6] shadow-sm"
                  : "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-blue-300 text-slate-900 dark:text-white"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                    isActive
                      ? "bg-white/15 text-white"
                      : "bg-blue-50 dark:bg-blue-950/40 text-[#004AC6] dark:text-blue-400"
                  }`}
                >
                  <Icon size={17} />
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                  }`}
                >
                  {tabCount}
                </span>
              </div>
              <p className="mt-3 text-sm font-extrabold">{tab.label}</p>
              <p
                className={`mt-0.5 text-[11px] leading-snug ${
                  isActive ? "text-blue-100" : "text-slate-500"
                }`}
              >
                {tab.description}
              </p>
            </button>
          );
        })}
      </div>

      {/* Main Content Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-2xs">
        {/* Toolbar */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300">
              <CurrentIcon size={17} />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                {currentTab.label}
              </h2>
              <p className="text-[11px] text-slate-500">
                {items.length} record{items.length === 1 ? "" : "s"} shown
              </p>
            </div>
          </div>

          <form
            onSubmit={handleSearchSubmit}
            className="flex items-center gap-2 w-full sm:w-auto"
          >
            <div className="relative flex-1 sm:w-64">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  if (!e.target.value.trim()) setSearchQuery("");
                }}
                placeholder={`Search ${currentTab.label.toLowerCase()}...`}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:border-[#004AC6]"
              />
            </div>
            <button
              type="submit"
              className="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-bold hover:bg-slate-800 transition cursor-pointer"
            >
              Search
            </button>
          </form>
        </div>

        {/* Table Header (Desktop) */}
        <div className="hidden md:grid grid-cols-[minmax(240px,1.5fr)_140px_180px_190px] gap-4 px-6 py-3 bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500">
          <span>Record</span>
          <span>Status</span>
          <span>Archived At</span>
          <span className="text-right">Actions</span>
        </div>

        {/* Body */}
        {isLoading ? (
          <TableSkeleton />
        ) : items.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center mb-4 text-slate-400">
              {searchQuery ? <Search size={22} /> : <Archive size={22} />}
            </div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {searchQuery
                ? "No matching archived records"
                : `No ${currentTab.label.toLowerCase()} found`}
            </h3>
            <p className="max-w-md mx-auto mt-1.5 text-xs text-slate-500">
              {searchQuery
                ? "Try a different keyword or clear the search filter."
                : "Closed stock locks, expired partner invites, and deleted support tickets will appear here."}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {items.map((item) => (
              <div
                key={item._id}
                className="grid grid-cols-1 md:grid-cols-[minmax(240px,1.5fr)_140px_180px_190px] gap-3 md:gap-4 px-5 sm:px-6 py-4 items-center hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0">
                    <CurrentIcon size={17} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                        {item.name}
                      </p>
                      {item.code && (
                        <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
                          {item.code}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">
                      {item.subtitle}
                    </p>
                  </div>
                </div>

                <div>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                    {item.statusLabel}
                  </span>
                </div>

                <div className="text-xs">
                  <div className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
                    <Clock3 size={12} className="text-slate-400" />
                    <span>{getRelativeTime(item.deletedAt)}</span>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    {formatDate(item.deletedAt)}
                  </p>
                </div>

                <div className="flex items-center justify-start md:justify-end gap-2">
                  {item.canRestore && (
                    <button
                      type="button"
                      disabled={restoreMutation.isPending}
                      onClick={() =>
                        restoreMutation.mutate({
                          type: item.type,
                          id: item._id,
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-[#004AC6] dark:text-blue-400 hover:bg-blue-100 text-xs font-bold transition cursor-pointer disabled:opacity-50"
                    >
                      <RotateCcw size={13} />
                      <span>Restore</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 hover:bg-rose-100 text-xs font-bold transition cursor-pointer"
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

      {/* Permanent Delete Modal (ILumaaDashboard Pattern) */}
      {deleteTarget && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={
              deleteMutation.isPending ? undefined : () => setDeleteTarget(null)
            }
          />
          <div className="relative w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="p-6">
              <div className="flex items-start justify-between">
                <div className="w-11 h-11 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-100 dark:border-rose-900 flex items-center justify-center">
                  <ShieldAlert size={21} className="text-rose-600" />
                </div>
                {!deleteMutation.isPending && (
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(null)}
                    className="w-8 h-8 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-400 hover:text-slate-700 transition cursor-pointer"
                  >
                    <X size={17} />
                  </button>
                )}
              </div>

              <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                Permanently delete this record?
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                This action permanently removes the record from your recycle
                bin.{" "}
                <span className="font-semibold text-rose-600">
                  It cannot be undone.
                </span>
              </p>

              <div className="mt-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3">
                <p className="text-[11px] text-slate-400 font-medium">Record</p>
                <p className="mt-0.5 text-xs font-bold text-slate-900 dark:text-white truncate">
                  {deleteTarget.name}
                </p>
                <p className="mt-0.5 text-[10px] text-slate-400 font-mono truncate">
                  {deleteTarget.code || deleteTarget._id}
                </p>
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-100 transition cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={async () => {
                  await deleteMutation.mutateAsync({
                    type: deleteTarget.type,
                    id: deleteTarget._id,
                  });
                  setDeleteTarget(null);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 transition flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {deleteMutation.isPending ? (
                  <>
                    <RefreshCw size={13} className="animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 size={13} />
                    <span>Delete Permanently</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
