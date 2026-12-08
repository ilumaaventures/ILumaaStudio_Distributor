import React, { useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Headset,
  Loader2,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
} from "lucide-react";
import PageHeader from "../../components/common/PageHeader";
import SupportModal from "../../components/shared/SupportModal";
import { useMySupportTicketsQuery } from "../../hooks/queries/useDistributorQueries";

const STATUS_TABS = ["all", "open", "in_progress", "resolved", "closed"];

export default function SupportTicketPage() {
  const {
    data: tickets = [],
    isLoading,
    isFetching,
    refetch,
  } = useMySupportTicketsQuery(true);

  const [expandedTicket, setExpandedTicket] = useState<string | null>(null);
  const [addTicketOpen, setAddTicketOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets.filter((t) => {
      const matchesStatus =
        statusFilter === "all" ||
        String(t.status || "").toLowerCase() === statusFilter;
      const matchesSearch =
        !q ||
        (t.ticketId || "").toLowerCase().includes(q) ||
        (t.subject || "").toLowerCase().includes(q) ||
        (t.message || "").toLowerCase().includes(q) ||
        (t.referenceId || "").toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [tickets, search, statusFilter]);

  const getStatusStyle = (status: string) => {
    switch (String(status || "").toLowerCase()) {
      case "open":
        return "bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300";
      case "in_progress":
      case "in progress":
        return "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300";
      case "resolved":
      case "closed":
        return "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300";
      default:
        return "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300";
    }
  };

  const formatLabel = (val: string) =>
    String(val || "open")
      .replace(/_/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());

  const toggleViewTickets = (ticketId: string) => {
    setExpandedTicket(expandedTicket === ticketId ? null : ticketId);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Headset}
        title="Distributor Support Tickets"
        subtitle="Track operational queries, dispatch escalations, payouts, and SuperAdmin responses"
        count={tickets.length}
        countLabel="Tickets"
        onRefresh={() => refetch()}
        isRefreshing={isFetching}
        primaryAction={{
          label: "Add Ticket",
          icon: Plus,
          onClick: () => setAddTicketOpen(true),
        }}
      />

      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-2xs overflow-hidden">
        {/* Header & Filters */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${
                  statusFilter === tab
                    ? "bg-[#004AC6] text-white shadow-2xs"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                {tab === "all" ? "All" : formatLabel(tab)}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ticket ID or subject..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs outline-none focus:border-[#004AC6]"
              />
            </div>

            <button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 cursor-pointer"
              title="Refresh Tickets"
            >
              <RefreshCw size={14} className={isFetching ? "animate-spin" : ""} />
            </button>
          </div>
        </div>

        {/* Tickets Table */}
        {isLoading ? (
          <div className="py-16 flex flex-col items-center justify-center text-slate-500 gap-2 text-xs">
            <Loader2 size={22} className="animate-spin text-[#004AC6]" />
            <span>Loading support tickets...</span>
          </div>
        ) : filteredTickets.length === 0 ? (
          <div className="py-14 text-center space-y-2 px-4">
            <MessageSquare size={28} className="mx-auto text-slate-300 dark:text-slate-600" />
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
              No support tickets found
            </p>
            <p className="text-xs text-slate-500">
              Click "Add Ticket" to raise an issue with ILUMAA SuperAdmin Operations.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 text-xs uppercase">
                <tr>
                  <th className="px-4 py-3 font-bold">Ticket ID</th>
                  <th className="px-4 py-3 font-bold">Subject</th>
                  <th className="px-4 py-3 font-bold">Category</th>
                  <th className="px-4 py-3 font-bold">Created Date</th>
                  <th className="px-4 py-3 font-bold">Status</th>
                  <th className="px-4 py-3 font-bold">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredTickets.map((ticket) => {
                  const rowId = ticket._id || ticket.ticketId;
                  return (
                    <React.Fragment key={rowId}>
                      <tr className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-3 font-mono text-xs font-bold text-[#004AC6] dark:text-blue-400">
                          {ticket.ticketId}
                        </td>
                        <td className="px-4 py-3 text-xs font-bold text-slate-900 dark:text-white">
                          {ticket.subject}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                          {formatLabel(ticket.category)}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500">
                          {ticket.createdAt
                            ? new Date(ticket.createdAt).toLocaleDateString("en-IN", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              })
                            : "-"}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${getStatusStyle(ticket.status)}`}
                          >
                            {formatLabel(ticket.status)}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            className="flex items-center gap-1 text-[#004AC6] dark:text-blue-400 text-xs font-bold hover:underline cursor-pointer"
                            onClick={() => toggleViewTickets(rowId)}
                          >
                            {expandedTicket === rowId ? (
                              <>
                                Hide <ChevronUp size={15} />
                              </>
                            ) : (
                              <>
                                View <ChevronDown size={15} />
                              </>
                            )}
                          </button>
                        </td>
                      </tr>

                      {expandedTicket === rowId && (
                        <tr>
                          <td
                            colSpan={6}
                            className="px-4 py-5 bg-slate-50/80 dark:bg-slate-800/30"
                          >
                            <div className="space-y-3">
                              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-1.5">
                                <div className="flex items-center justify-between text-xs">
                                  <h3 className="font-extrabold text-slate-900 dark:text-white">
                                    Your Question
                                  </h3>
                                  {ticket.referenceId && (
                                    <span className="font-mono font-bold text-[#004AC6]">
                                      Ref: {ticket.referenceId}
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                                  {ticket.message}
                                </p>
                              </div>

                              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-1.5">
                                <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
                                  SuperAdmin Support Response
                                </h3>
                                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                                  {ticket.adminNotes ||
                                    "Your ticket is queued with ILUMAA SuperAdmin Operations. You will receive an update shortly."}
                                </p>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <SupportModal
        open={addTicketOpen}
        onClose={() => {
          setAddTicketOpen(false);
          refetch();
        }}
      />
    </div>
  );
}
