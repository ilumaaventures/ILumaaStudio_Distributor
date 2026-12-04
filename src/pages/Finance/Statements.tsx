import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Download, FileBarChart, Printer } from "lucide-react";
import PageHeader from "../../components/common/PageHeader";
import DataTable from "../../components/common/DataTable";
import StatusBadge from "../../components/common/StatusBadge";
import Modal from "../../components/common/Modal";
import { useStatementsQuery } from "../../hooks/queries/useDistributorQueries";
import type { StatementRecord } from "../../types/distributor";
import { exportToCsv, formatCurrency } from "../../utils/formatters";

export default function Statements() {
  const { data: statements = [], isLoading, refetch, isFetching } = useStatementsQuery();
  const [activeStatement, setActiveStatement] = useState<StatementRecord | null>(
    null,
  );

  const columns = useMemo<ColumnDef<StatementRecord>[]>(
    () => [
      {
        accessorKey: "statementNo",
        header: "Statement #",
        cell: ({ row }) => (
          <span className="font-mono font-bold text-[#004AC6] dark:text-blue-400">
            {row.original.statementNo}
          </span>
        ),
      },
      {
        accessorKey: "period",
        header: "Billing Period",
        cell: ({ row }) => (
          <span className="font-bold text-slate-900 dark:text-white">
            {row.original.period}
          </span>
        ),
      },
      {
        accessorKey: "grossEarnings",
        header: "Gross Earnings",
        cell: ({ row }) => formatCurrency(row.original.grossEarnings),
      },
      {
        accessorKey: "tdsDeducted",
        header: "TDS (5%)",
        cell: ({ row }) => (
          <span className="text-rose-600 font-semibold">
            -{formatCurrency(row.original.tdsDeducted)}
          </span>
        ),
      },
      {
        accessorKey: "gstAmount",
        header: "GST Summary",
        cell: ({ row }) => formatCurrency(row.original.gstAmount),
      },
      {
        accessorKey: "netPayable",
        header: "Net Settled",
        cell: ({ row }) => (
          <span className="font-extrabold text-emerald-600">
            {formatCurrency(row.original.netPayable)}
          </span>
        ),
      },
      {
        accessorKey: "payoutStatus",
        header: "Status",
        cell: ({ row }) => <StatusBadge status={row.original.payoutStatus} />,
      },
      {
        id: "actions",
        header: "View",
        enableSorting: false,
        cell: ({ row }) => (
          <button
            type="button"
            onClick={() => setActiveStatement(row.original)}
            className="px-3 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-[#004AC6] dark:text-blue-400 text-xs font-bold cursor-pointer"
          >
            Preview
          </button>
        ),
      },
    ],
    [],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        icon={FileBarChart}
        title="Monthly Settlement & Tax Statements"
        subtitle="Download GST-compliant commission statements and TDS deduction certificates"
        count={statements.length}
        countLabel="Statements"
        onRefresh={() => refetch()}
        isRefreshing={isFetching}
        secondaryActions={[
          {
            label: "Export All CSV",
            icon: Download,
            onClick: () =>
              exportToCsv(
                "monthly-commission-statements",
                statements.map((s) => ({
                  StatementNo: s.statementNo,
                  Period: s.period,
                  GrossEarnings: s.grossEarnings,
                  TDS: s.tdsDeducted,
                  GST: s.gstAmount,
                  NetPayable: s.netPayable,
                  Status: s.payoutStatus,
                })),
              ),
          },
        ]}
      />

      <DataTable data={statements} columns={columns} loading={isLoading} />

      <Modal
        open={Boolean(activeStatement)}
        onClose={() => setActiveStatement(null)}
        title={`Commission Statement · ${activeStatement?.statementNo || ""}`}
        subtitle={`Period: ${activeStatement?.period || ""}`}
        footer={
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#004AC6] text-white text-xs font-bold cursor-pointer"
          >
            <Printer size={14} /> Print Statement
          </button>
        }
      >
        {activeStatement && (
          <div className="space-y-3 text-xs">
            <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500">Generated Date</span>
              <span className="font-bold">{activeStatement.generatedDate}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500">Gross Commission & Margin</span>
              <span className="font-bold">{formatCurrency(activeStatement.grossEarnings)}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500">TDS Deducted (Section 194H)</span>
              <span className="font-bold text-rose-600">
                -{formatCurrency(activeStatement.tdsDeducted)}
              </span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500">Applicable GST Input Reference</span>
              <span className="font-bold">{formatCurrency(activeStatement.gstAmount)}</span>
            </div>
            <div className="flex justify-between py-3 px-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30">
              <span className="font-bold text-emerald-800 dark:text-emerald-300">
                Net Settled Amount
              </span>
              <span className="text-sm font-extrabold text-emerald-700 dark:text-emerald-400">
                {formatCurrency(activeStatement.netPayable)}
              </span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
