import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Download, Receipt } from "lucide-react";
import PageHeader from "../../components/common/PageHeader";
import FilterBar from "../../components/common/FilterBar";
import DataTable from "../../components/common/DataTable";
import StatusBadge from "../../components/common/StatusBadge";
import { useTransactionsQuery } from "../../hooks/queries/useDistributorQueries";
import type { WalletTransaction } from "../../types/distributor";
import { exportToCsv, formatCurrency } from "../../utils/formatters";

export default function Transactions() {
  const { data: txns = [], isLoading, refetch, isFetching } = useTransactionsQuery();
  const [search, setSearch] = useState("");
  const [directionTab, setDirectionTab] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return txns.filter((t) => {
      const matchesSearch =
        !q ||
        t.referenceId.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q);
      const matchesDir = directionTab === "All" || t.direction === directionTab;
      const matchesType = typeFilter === "All" || t.type === typeFilter;
      return matchesSearch && matchesDir && matchesType;
    });
  }, [txns, search, directionTab, typeFilter]);

  const columns = useMemo<ColumnDef<WalletTransaction>[]>(
    () => [
      {
        accessorKey: "referenceId",
        header: "Reference ID",
        cell: ({ row }) => (
          <span className="font-mono font-bold text-[#004AC6] dark:text-blue-400">
            {row.original.referenceId}
          </span>
        ),
      },
      {
        accessorKey: "date",
        header: "Timestamp",
      },
      {
        accessorKey: "description",
        header: "Description",
        cell: ({ row }) => (
          <span className="font-semibold text-slate-800 dark:text-slate-100">
            {row.original.description}
          </span>
        ),
      },
      {
        accessorKey: "type",
        header: "Category",
        cell: ({ row }) => (
          <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[11px] font-bold">
            {row.original.type}
          </span>
        ),
      },
      {
        accessorKey: "amount",
        header: "Amount",
        cell: ({ row }) => (
          <span
            className={`font-extrabold ${
              row.original.direction === "Credit"
                ? "text-emerald-600"
                : "text-rose-600"
            }`}
          >
            {row.original.direction === "Credit" ? "+" : "-"}
            {formatCurrency(row.original.amount)}
          </span>
        ),
      },
      {
        accessorKey: "balanceAfter",
        header: "Closing Balance",
        cell: ({ row }) => (
          <span className="font-bold">{formatCurrency(row.original.balanceAfter)}</span>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
    ],
    [],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Receipt}
        title="Financial Transactions Ledger"
        subtitle="Audit every commission credit, order settlement, and NEFT bank payout"
        count={txns.length}
        countLabel="Entries"
        onRefresh={() => refetch()}
        isRefreshing={isFetching}
        secondaryActions={[
          {
            label: "Export Ledger",
            icon: Download,
            onClick: () =>
              exportToCsv(
                "distributor-transactions",
                filtered.map((t) => ({
                  ReferenceID: t.referenceId,
                  Date: t.date,
                  Description: t.description,
                  Type: t.type,
                  Direction: t.direction,
                  Amount: t.amount,
                  ClosingBalance: t.balanceAfter,
                  Status: t.status,
                })),
              ),
          },
        ]}
      />

      <FilterBar
        tabs={[
          { id: "All", label: "All Entries", count: txns.length },
          {
            id: "Credit",
            label: "Credits",
            count: txns.filter((t) => t.direction === "Credit").length,
          },
          {
            id: "Debit",
            label: "Payouts / Debits",
            count: txns.filter((t) => t.direction === "Debit").length,
          },
        ]}
        activeTab={directionTab}
        onTabChange={setDirectionTab}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by reference ID or description..."
        filters={[
          {
            value: typeFilter,
            onChange: setTypeFilter,
            options: [
              "All",
              "Commission",
              "Order Settlement",
              "Bonus",
              "Payout",
            ],
          },
        ]}
        onReset={() => {
          setSearch("");
          setDirectionTab("All");
          setTypeFilter("All");
        }}
      />

      <DataTable data={filtered} columns={columns} loading={isLoading} />
    </div>
  );
}
