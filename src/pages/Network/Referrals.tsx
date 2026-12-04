import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import type { ColumnDef } from "@tanstack/react-table";
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  GitBranch,
  IndianRupee,
  Share2,
  UserPlus,
  Users,
} from "lucide-react";
import toast from "react-hot-toast";
import PageHeader from "../../components/common/PageHeader";
import StatCard from "../../components/common/StatCard";
import FilterBar from "../../components/common/FilterBar";
import DataTable from "../../components/common/DataTable";
import StatusBadge from "../../components/common/StatusBadge";
import { ReferralInviteModal } from "../../components/modals/OperationsModals";
import {
  useConvertReferralMutation,
  useReferralsQuery,
} from "../../hooks/queries/useDistributorQueries";
import { useAppSelector } from "../../redux/store";
import type { ReferralRecord } from "../../types/distributor";
import { formatCurrency } from "../../utils/formatters";
import { buildDistributorJoinUrl } from "../../utils/studioLinks";

export default function Referrals() {
  const { user } = useAppSelector((state) => state.auth);
  const { data: referrals = [], isLoading, refetch, isFetching } = useReferralsQuery();
  const convertReferral = useConvertReferralMutation();

  const [search, setSearch] = useState("");
  const [statusTab, setStatusTab] = useState("All");
  const [inviteOpen, setInviteOpen] = useState(false);

  const referralCode = user?.referralCode || "ILM-AARAV-001";
  const referralLink = buildDistributorJoinUrl(referralCode);

  const copyText = (value: string, label: string) => {
    navigator.clipboard?.writeText(value);
    toast.success(`${label} copied to clipboard`);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return referrals.filter((r) => {
      const matchesSearch =
        !q ||
        r.inviteeName.toLowerCase().includes(q) ||
        r.code.toLowerCase().includes(q) ||
        r.city.toLowerCase().includes(q);
      const matchesStatus = statusTab === "All" || r.status === statusTab;
      return matchesSearch && matchesStatus;
    });
  }, [referrals, search, statusTab]);

  const totalEarned = referrals.reduce((sum, r) => sum + r.commissionEarned, 0);
  const convertedCount = referrals.filter((r) => r.status === "Converted").length;

  const columns = useMemo<ColumnDef<ReferralRecord>[]>(
    () => [
      {
        accessorKey: "code",
        header: "Invite Code",
        cell: ({ row }) => (
          <span className="font-mono font-bold text-[#004AC6] dark:text-blue-400">
            {row.original.code}
          </span>
        ),
      },
      {
        accessorKey: "inviteeName",
        header: "Invited Partner",
        cell: ({ row }) => (
          <div>
            <p className="font-bold text-slate-900 dark:text-white">
              {row.original.inviteeName}
            </p>
            <p className="text-[11px] text-slate-400">
              {row.original.inviteeEmail} · {row.original.city}
            </p>
          </div>
        ),
      },
      {
        accessorKey: "sponsorName",
        header: "Tree Sponsor",
        cell: ({ row }) => (
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            {row.original.sponsorName || "Aarav Mehta (Root)"}
          </span>
        ),
      },
      {
        accessorKey: "tier",
        header: "Target Tier",
        cell: ({ row }) => (
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            {row.original.tier}
          </span>
        ),
      },
      {
        accessorKey: "commissionEarned",
        header: "Bonus Earned",
        cell: ({ row }) => (
          <span className="font-extrabold text-emerald-600 dark:text-emerald-400">
            {formatCurrency(row.original.commissionEarned)}
          </span>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        id: "actions",
        header: "Network Action",
        enableSorting: false,
        cell: ({ row }) =>
          row.original.status !== "Converted" ? (
            <button
              type="button"
              disabled={convertReferral.isPending}
              onClick={() => convertReferral.mutate(row.original.id)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 text-[11px] font-bold cursor-pointer disabled:opacity-50"
              title="Approve KYC and place node into Network Tree"
            >
              <GitBranch size={12} />
              <span>Onboard to Tree</span>
            </button>
          ) : (
            <span className="text-[11px] font-semibold text-slate-400">
              Active in Tree
            </span>
          ),
      },
    ],
    [convertReferral],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        icon={UserPlus}
        title="Partner Referrals & Onboarding"
        subtitle="Expand your distributor network, choose sponsor placement, and earn onboarding bonuses"
        count={referrals.length}
        countLabel="Invites"
        onRefresh={() => refetch()}
        isRefreshing={isFetching}
        primaryAction={{
          label: "Invite New Partner",
          icon: UserPlus,
          onClick: () => setInviteOpen(true),
        }}
      />

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-blue-50 text-[#004AC6] border border-blue-100">
            Master Sponsor Link
          </span>
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white pt-1">
            Share your verified distributor onboarding link
          </h2>
          <p className="text-xs text-slate-500">
            Earn ₹5,000 instant onboarding bonus + up to 7% Level-1 commission on partner inventory volume.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-700 dark:text-slate-200">
            <span className="truncate max-w-[260px]">{referralLink}</span>
            <button
              type="button"
              onClick={() => copyText(referralLink, "Referral link")}
              className="p-1 text-[#004AC6] hover:bg-blue-50 rounded-md cursor-pointer"
              title="Copy link"
            >
              <Copy size={14} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => copyText(referralCode, "Sponsor code")}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#004AC6] hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
          >
            <Share2 size={14} />
            <span>Code: {referralCode}</span>
          </button>

          <Link
            to={`/join?ref=${encodeURIComponent(referralCode)}`}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 text-xs font-bold"
          >
            <ExternalLink size={13} />
            <span>Open Join Flow</span>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Total Invitations"
          value={referrals.length}
          icon={Users}
          color="blue"
        />
        <StatCard
          label="Converted Partners"
          value={convertedCount}
          icon={CheckCircle2}
          color="emerald"
        />
        <StatCard
          label="Referral Bonuses Earned"
          value={formatCurrency(totalEarned)}
          icon={IndianRupee}
          color="purple"
        />
      </div>

      <FilterBar
        tabs={[
          { id: "All", label: "All Invites", count: referrals.length },
          { id: "Converted", label: "Converted", count: convertedCount },
          {
            id: "Registered",
            label: "Registered",
            count: referrals.filter((r) => r.status === "Registered").length,
          },
          {
            id: "Invited",
            label: "Invited",
            count: referrals.filter((r) => r.status === "Invited").length,
          },
        ]}
        activeTab={statusTab}
        onTabChange={setStatusTab}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search invitee name, code, or city..."
        onReset={() => {
          setSearch("");
          setStatusTab("All");
        }}
      />

      <DataTable data={filtered} columns={columns} loading={isLoading} />

      <ReferralInviteModal open={inviteOpen} onClose={() => setInviteOpen(false)} />
    </div>
  );
}
