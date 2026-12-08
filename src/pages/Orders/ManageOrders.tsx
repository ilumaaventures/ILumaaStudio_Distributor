import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  Download,
  Eye,
  Plus,
  ShoppingCart,
  Trash2,
  CheckCircle2,
  Clock,
  Truck,
  Package,
} from "lucide-react";
import PageHeader from "../../components/common/PageHeader";
import StatCard from "../../components/common/StatCard";
import FilterBar from "../../components/common/FilterBar";
import DataTable from "../../components/common/DataTable";
import StatusBadge from "../../components/common/StatusBadge";
import ConfirmModal from "../../components/common/ConfirmModal";
import CreateOrderModal from "../../components/modals/CreateOrderModal";
import OrderDetailsModal from "../../components/modals/OrderDetailsModal";
import {
  useArchiveOrderMutation,
  useOrdersQuery,
} from "../../hooks/queries/useDistributorQueries";
import type { DistributorOrder } from "../../types/distributor";
import { exportToCsv, formatCurrency } from "../../utils/formatters";
import { useNavigate } from "react-router-dom";

export default function ManageOrders() {
  const navigate = useNavigate();
  const {
    data: orders = [],
    isLoading,
    refetch,
    isFetching,
  } = useOrdersQuery();
  const archiveOrder = useArchiveOrderMutation();

  const [search, setSearch] = useState("");
  const [statusTab, setStatusTab] = useState("All");
  const [paymentFilter, setPaymentFilter] = useState("All");
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<DistributorOrder | null>(
    null,
  );
  const [archiveTarget, setArchiveTarget] = useState<DistributorOrder | null>(
    null,
  );

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((ord) => {
      const matchesSearch =
        !q ||
        ord.orderNumber.toLowerCase().includes(q) ||
        ord.retailer.toLowerCase().includes(q) ||
        ord.city.toLowerCase().includes(q);
      const matchesStatus = statusTab === "All" || ord.status === statusTab;
      const matchesPayment =
        paymentFilter === "All" || ord.paymentStatus === paymentFilter;
      return matchesSearch && matchesStatus && matchesPayment;
    });
  }, [orders, search, statusTab, paymentFilter]);

  const counts = useMemo(
    () => ({
      all: orders.length,
      pending: orders.filter((o) => o.status === "Pending").length,
      processing: orders.filter((o) => o.status === "Processing").length,
      inTransit: orders.filter((o) => o.status === "In Transit").length,
      delivered: orders.filter((o) => o.status === "Delivered").length,
    }),
    [orders],
  );

  const columns = useMemo<ColumnDef<DistributorOrder>[]>(
    () => [
      {
        accessorKey: "orderNumber",
        header: "Order ID",
        cell: ({ row }) => (
          <span className="font-mono font-bold text-[#004AC6] dark:text-blue-400">
            {row.original.orderNumber}
          </span>
        ),
      },
      {
        accessorKey: "retailer",
        header: "Retailer / Destination",
        cell: ({ row }) => (
          <div>
            <p className="font-bold text-slate-900 dark:text-white">
              {row.original.retailer}
            </p>
            <p className="text-[11px] text-slate-400">
              {row.original.city}, {row.original.state} · {row.original.contact}
            </p>
          </div>
        ),
      },
      {
        accessorKey: "date",
        header: "Order Date",
        cell: ({ row }) => (
          <span className="text-slate-500">{row.original.date}</span>
        ),
      },
      {
        accessorKey: "itemsCount",
        header: "Units",
        cell: ({ row }) => (
          <span className="font-semibold">{row.original.itemsCount} pcs</span>
        ),
      },
      {
        accessorKey: "totalAmount",
        header: "Total Value",
        cell: ({ row }) => (
          <span className="font-extrabold text-slate-900 dark:text-white">
            {formatCurrency(row.original.totalAmount)}
          </span>
        ),
      },
      {
        accessorKey: "paymentStatus",
        header: "Payment",
        cell: ({ row }) => <StatusBadge status={row.original.paymentStatus} />,
      },
      {
        accessorKey: "status",
        header: "Fulfillment",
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
              onClick={() => setSelectedOrder(row.original)}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-blue-50 hover:text-[#004AC6] cursor-pointer"
              title="Inspect Invoice & Status"
            >
              <Eye size={14} />
            </button>
            <button
              type="button"
              onClick={() => setArchiveTarget(row.original)}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
              title="Move to Recycle Bin"
            >
              <Trash2 size={14} />
            </button>
          </div>
        ),
      },
    ],
    [],
  );

  const handleExport = () => {
    exportToCsv(
      "distributor-orders-ledger",
      filteredOrders.map((o) => ({
        OrderNumber: o.orderNumber,
        Retailer: o.retailer,
        City: o.city,
        State: o.state,
        Units: o.itemsCount,
        AmountINR: o.totalAmount,
        PaymentStatus: o.paymentStatus,
        FulfillmentStatus: o.status,
        Date: o.date,
      })),
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={ShoppingCart}
        title="Orders & Wholesale Sales"
        subtitle="Manage retailer purchase orders, warehouse allocation, and dispatch invoices"
        count={orders.length}
        countLabel="Orders"
        onRefresh={() => refetch()}
        isRefreshing={isFetching}
        secondaryActions={[
          { label: "Export CSV", icon: Download, onClick: handleExport },
          {
            label: "Browse Products",
            icon: Package,
            onClick: () => navigate("/products"),
          },
        ]}
        primaryAction={{
          label: "Create Order",
          icon: Plus,
          onClick: () => setCreateModalOpen(true),
        }}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Orders"
          value={counts.all}
          icon={ShoppingCart}
          color="blue"
          active={statusTab === "All"}
          onClick={() => setStatusTab("All")}
        />
        <StatCard
          label="Pending Dispatch"
          value={counts.pending}
          icon={Clock}
          color="amber"
          active={statusTab === "Pending"}
          onClick={() => setStatusTab("Pending")}
        />
        <StatCard
          label="In Transit"
          value={counts.inTransit}
          icon={Truck}
          color="indigo"
          active={statusTab === "In Transit"}
          onClick={() => setStatusTab("In Transit")}
        />
        <StatCard
          label="Delivered"
          value={counts.delivered}
          icon={CheckCircle2}
          color="emerald"
          active={statusTab === "Delivered"}
          onClick={() => setStatusTab("Delivered")}
        />
      </div>

      <FilterBar
        tabs={[
          { id: "All", label: "All Orders", count: counts.all },
          { id: "Pending", label: "Pending", count: counts.pending },
          { id: "Processing", label: "Processing", count: counts.processing },
          { id: "In Transit", label: "In Transit", count: counts.inTransit },
          { id: "Delivered", label: "Delivered", count: counts.delivered },
        ]}
        activeTab={statusTab}
        onTabChange={setStatusTab}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by Order ID, retailer name, or city..."
        filters={[
          {
            value: paymentFilter,
            onChange: setPaymentFilter,
            options: [
              { value: "All", label: "All Payment Terms" },
              { value: "Paid", label: "Paid" },
              { value: "Credit Terms", label: "Credit Terms" },
              { value: "Pending", label: "Pending" },
            ],
          },
        ]}
        onReset={() => {
          setSearch("");
          setStatusTab("All");
          setPaymentFilter("All");
        }}
      />

      <DataTable
        data={filteredOrders}
        columns={columns}
        loading={isLoading}
        emptyTitle="No matching dispatch orders"
        emptyDescription="Create a new wholesale dispatch order or clear your active search filters."
      />

      <CreateOrderModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
      />

      <OrderDetailsModal
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
      />

      <ConfirmModal
        open={Boolean(archiveTarget)}
        onClose={() => setArchiveTarget(null)}
        title="Move Order to Recycle Bin?"
        description={`Order ${archiveTarget?.orderNumber} (${archiveTarget?.retailer}) will be archived to the Recycle Bin where it can be restored anytime.`}
        confirmLabel="Move to Recycle Bin"
        loading={archiveOrder.isPending}
        onConfirm={async () => {
          if (archiveTarget) {
            await archiveOrder.mutateAsync(archiveTarget.id);
            setArchiveTarget(null);
          }
        }}
      />
    </div>
  );
}
