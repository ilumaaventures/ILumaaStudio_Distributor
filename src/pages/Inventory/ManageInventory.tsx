import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { ColumnDef } from "@tanstack/react-table";
import {
  AlertTriangle,
  ArrowUpDown,
  Boxes,
  Copy,
  Download,
  ExternalLink,
  Eye,
  Link2,
  PackageCheck,
  Plus,
  Trash2,
} from "lucide-react";
import toast from "react-hot-toast";
import PageHeader from "../../components/common/PageHeader";
import StatCard from "../../components/common/StatCard";
import FilterBar from "../../components/common/FilterBar";
import DataTable from "../../components/common/DataTable";
import StatusBadge from "../../components/common/StatusBadge";
import ConfirmModal from "../../components/common/ConfirmModal";
import {
  AddSkuModal,
  StockAdjustmentModal,
} from "../../components/modals/InventoryModals";
import {
  useArchiveSkuMutation,
  useInventoryQuery,
} from "../../hooks/queries/useDistributorQueries";
import type { InventoryItem } from "../../types/distributor";
import { useAppSelector } from "../../redux/store";
import {
  exportToCsv,
  formatCurrency,
  formatNumber,
} from "../../utils/formatters";
import { buildStudioProductLink } from "../../utils/studioLinks";

export default function ManageInventory() {
  const navigate = useNavigate();
  const { user } = useAppSelector((state) => state.auth);
  const {
    data: inventory = [],
    isLoading,
    refetch,
    isFetching,
  } = useInventoryQuery();
  const archiveSku = useArchiveSkuMutation();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [adjustItem, setAdjustItem] = useState<InventoryItem | null>(null);
  const [addSkuOpen, setAddSkuOpen] = useState(false);
  const [archiveTarget, setArchiveTarget] = useState<InventoryItem | null>(
    null,
  );

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(inventory.map((i) => i.category)))],
    [inventory],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inventory.filter((item) => {
      const matchesSearch =
        !q ||
        item.sku.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.warehouse.toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === "All" || item.status === statusFilter;
      const matchesCat =
        categoryFilter === "All" || item.category === categoryFilter;
      return matchesSearch && matchesStatus && matchesCat;
    });
  }, [inventory, search, statusFilter, categoryFilter]);

  const stats = useMemo(
    () => ({
      totalUnits: inventory.reduce((sum, i) => sum + i.inStock, 0),
      lowStock: inventory.filter((i) => i.status === "Low Stock").length,
      outOfStock: inventory.filter((i) => i.status === "Out of Stock").length,
      stockValuation: inventory.reduce(
        (sum, i) => sum + i.inStock * i.unitPrice,
        0,
      ),
    }),
    [inventory],
  );

  const columns = useMemo<ColumnDef<InventoryItem>[]>(
    () => [
      {
        accessorKey: "sku",
        header: "SKU / Batch",
        cell: ({ row }) => (
          <div>
            <p className="font-mono font-bold text-[#004AC6] dark:text-blue-400">
              {row.original.sku}
            </p>
            <p className="text-[10px] text-slate-400">
              {row.original.batchNumber}
            </p>
          </div>
        ),
      },
      {
        accessorKey: "name",
        header: "Product & Warehouse",
        cell: ({ row }) => (
          <div>
            <button
              type="button"
              onClick={() => navigate(`/inventory/${row.original.id}`)}
              className="text-left font-bold text-slate-900 dark:text-white hover:text-[#004AC6] dark:hover:text-blue-400 transition-colors cursor-pointer"
            >
              {row.original.name}
            </button>
            <p className="text-[11px] text-slate-400">
              {row.original.category} · {row.original.warehouse}
            </p>
          </div>
        ),
      },
      {
        id: "studioUrl",
        header: "Studio Referral URL",
        enableSorting: false,
        cell: ({ row }) => {
          const linkMeta = buildStudioProductLink(row.original, user);
          return (
            <div className="flex items-center gap-1.5 max-w-[230px]">
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200/80 dark:border-indigo-900/60 min-w-0 flex-1">
                <Link2
                  size={11}
                  className="text-indigo-600 dark:text-indigo-400 shrink-0"
                />
                <span
                  className="text-[10px] font-mono font-semibold text-indigo-800 dark:text-indigo-200 truncate"
                  title={linkMeta.url}
                >
                  {linkMeta.shortDisplay}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(linkMeta.url);
                  toast.success(`Copied Studio URL for ${row.original.sku}`);
                }}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 cursor-pointer shrink-0"
                title={`Copy unique URL (${linkMeta.attributionToken})`}
              >
                <Copy size={12} />
              </button>
              <a
                href={linkMeta.url}
                target="_blank"
                rel="noopener noreferrer"
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-blue-600 hover:bg-blue-50 shrink-0"
                title="Open product on studio.localhost"
              >
                <ExternalLink size={12} />
              </a>
            </div>
          );
        },
      },
      {
        accessorKey: "inStock",
        header: "Available",
        cell: ({ row }) => (
          <div>
            <span className="font-extrabold text-slate-900 dark:text-white">
              {formatNumber(row.original.inStock)}
            </span>{" "}
            <span className="text-[11px] text-slate-400">
              ({row.original.reserved} reserved)
            </span>
          </div>
        ),
      },
      {
        accessorKey: "unitPrice",
        header: "B2B Rate",
        cell: ({ row }) => (
          <div>
            <p className="font-bold text-slate-900 dark:text-white">
              {formatCurrency(row.original.unitPrice)}
            </p>
            <p className="text-[10px] text-slate-400">
              MRP {formatCurrency(row.original.mrp)}
            </p>
          </div>
        ),
      },
      {
        accessorKey: "status",
        header: "Health",
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        id: "actions",
        header: "Actions",
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => navigate(`/inventory/${row.original.id}`)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-blue-50 hover:text-[#004AC6] text-[11px] font-bold cursor-pointer"
              title="View Full Inventory & Studio Link Details"
            >
              <Eye size={13} />
              <span>Details</span>
            </button>
            <button
              type="button"
              onClick={() => setAdjustItem(row.original)}
              className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-[#004AC6] dark:text-blue-400 hover:bg-blue-100 cursor-pointer"
              title="Adjust Stock"
            >
              <ArrowUpDown size={13} />
            </button>
            <button
              type="button"
              onClick={() => setArchiveTarget(row.original)}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-600 cursor-pointer"
              title="Archive SKU"
            >
              <Trash2 size={13} />
            </button>
          </div>
        ),
      },
    ],
    [navigate, user],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Boxes}
        title="My Inventory & Stock"
        subtitle="Track real-time stock balances, reserve allocations, and inter-hub transfers"
        countLabel="SKUs"
        onRefresh={() => refetch()}
        isRefreshing={isFetching}
        secondaryActions={[
          {
            label: "Export Stock",
            icon: Download,
            onClick: () =>
              exportToCsv(
                "warehouse-inventory",
                filtered.map((i) => ({
                  SKU: i.sku,
                  Name: i.name,
                  Category: i.category,
                  Warehouse: i.warehouse,
                  InStock: i.inStock,
                  Reserved: i.reserved,
                  UnitPrice: i.unitPrice,
                  Status: i.status,
                  StudioReferralUrl: buildStudioProductLink(i, user).url,
                })),
              ),
          },
          {
            label: "Browse Products",
            icon: PackageCheck,
            onClick: () => navigate("/products"),
          },
        ]}
        primaryAction={{
          label: "Register SKU",
          icon: Plus,
          onClick: () => setAddSkuOpen(true),
        }}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Warehouse Units"
          value={formatNumber(stats.totalUnits)}
          icon={Boxes}
          color="blue"
          active={statusFilter === "All"}
          onClick={() => setStatusFilter("All")}
        />
        <StatCard
          label="Inventory Valuation"
          value={formatCurrency(stats.stockValuation)}
          icon={PackageCheck}
          color="emerald"
        />
        <StatCard
          label="Low Stock SKUs"
          value={stats.lowStock}
          icon={AlertTriangle}
          color="amber"
          active={statusFilter === "Low Stock"}
          onClick={() => setStatusFilter("Low Stock")}
        />
        <StatCard
          label="Out of Stock"
          value={stats.outOfStock}
          icon={AlertTriangle}
          color="rose"
          active={statusFilter === "Out of Stock"}
          onClick={() => setStatusFilter("Out of Stock")}
        />
      </div>

      <FilterBar
        tabs={[
          { id: "All", label: "All SKUs", count: inventory.length },
          {
            id: "In Stock",
            label: "Healthy",
            count: inventory.filter((i) => i.status === "In Stock").length,
          },
          { id: "Low Stock", label: "Low Stock", count: stats.lowStock },
          {
            id: "Out of Stock",
            label: "Out of Stock",
            count: stats.outOfStock,
          },
        ]}
        activeTab={statusFilter}
        onTabChange={setStatusFilter}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by SKU code, product name, or warehouse..."
        filters={[
          {
            value: categoryFilter,
            onChange: setCategoryFilter,
            options: categories,
          },
        ]}
        onReset={() => {
          setSearch("");
          setStatusFilter("All");
          setCategoryFilter("All");
        }}
      />

      <DataTable
        data={filtered}
        columns={columns}
        loading={isLoading}
        emptyTitle="No matching inventory SKUs"
      />

      <StockAdjustmentModal
        item={adjustItem}
        onClose={() => setAdjustItem(null)}
      />

      <AddSkuModal open={addSkuOpen} onClose={() => setAddSkuOpen(false)} />

      <ConfirmModal
        open={Boolean(archiveTarget)}
        onClose={() => setArchiveTarget(null)}
        title="Archive SKU to Recycle Bin?"
        description={`SKU ${archiveTarget?.sku} (${archiveTarget?.name}) will be moved to the Recycle Bin.`}
        confirmLabel="Archive SKU"
        loading={archiveSku.isPending}
        onConfirm={async () => {
          if (archiveTarget) {
            await archiveSku.mutateAsync(archiveTarget.id);
            setArchiveTarget(null);
          }
        }}
      />
    </div>
  );
}
