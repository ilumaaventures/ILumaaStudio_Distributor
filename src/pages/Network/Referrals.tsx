import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { ColumnDef } from "@tanstack/react-table";
import {
  Building2,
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
  useRecommendationsTrackingQuery,
  useReferralDashboardQuery,
} from "../../hooks/queries/useDistributorQueries";
import { useAppSelector } from "../../redux/store";
import type { ReferralRecord } from "../../types/distributor";
import { formatCurrency } from "../../utils/formatters";
import { buildDistributorJoinUrl } from "../../utils/studioLinks";
import {
  getDistributorActivationMessage,
  isDistributorHubActive,
} from "../../utils/distributorActivation";

export default function Referrals() {
  const navigate = useNavigate();
  const { user } = useAppSelector((state) => state.auth);
  const hubActive = isDistributorHubActive(user);

  const requireActiveHub = () => {
    if (hubActive) return true;
    toast.error(getDistributorActivationMessage(user));
    navigate("/kyc");
    return false;
  };
  const {
    data: referralDashboard,
    isLoading,
    refetch,
    isFetching,
  } = useReferralDashboardQuery();
  const { data: recTracking } = useRecommendationsTrackingQuery();
  const convertReferral = useConvertReferralMutation();

  const referrals = useMemo(
    () => referralDashboard?.invites || [],
    [referralDashboard],
  );
  const referredBusinesses = useMemo(
    () => referralDashboard?.referredBusinesses || [],
    [referralDashboard],
  );
  const directPartners = useMemo(
    () => referralDashboard?.directPartners || [],
    [referralDashboard],
  );

  const [search, setSearch] = useState("");
  const [statusTab, setStatusTab] = useState("All");
  const [inviteOpen, setInviteOpen] = useState(false);

  const referralCode =
    referralDashboard?.myReferralCode ||
    user?.referralCode ||
    user?.distributorId ||
    "";
  const referralLink =
    referralDashboard?.shareLinks?.partnerJoinUrl ||
    buildDistributorJoinUrl(referralCode);
  const businessReferralLink =
    referralDashboard?.shareLinks?.businessRegisterUrl ||
    `https://dashboard.localhost:5173/register-business?ref=${encodeURIComponent(referralCode)}`;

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
          row.original.inviteeType === "BUSINESS" ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-600">
              <Building2 size={12} />
              <span>{row.original.status === "Converted" ? "Business Linked" : "Business Invite"}</span>
            </span>
          ) : row.original.status !== "Converted" && row.original.status !== "Registered" ? (
            <button
              type="button"
              disabled={convertReferral.isPending}
              onClick={() => {
                if (!requireActiveHub()) return;
                convertReferral.mutate(row.original.id);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 text-[11px] font-bold cursor-pointer disabled:opacity-50"
              title="Place partner node into Network Tree for KYC review"
            >
              <GitBranch size={12} />
              <span>Place Partner in Tree</span>
            </button>
          ) : (
            <span className="text-[11px] font-semibold text-slate-400">
              Placed in Tree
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
          onClick: () => {
            if (!requireActiveHub()) return;
            setInviteOpen(true);
          },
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

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-wrap">
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-700 dark:text-slate-200">
            <span className="truncate max-w-[220px]">{referralLink}</span>
            <button
              type="button"
              onClick={() => copyText(referralLink, "Partner referral link")}
              className="p-1 text-[#004AC6] hover:bg-blue-50 rounded-md cursor-pointer"
              title="Copy partner referral link"
            >
              <Copy size={14} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => copyText(businessReferralLink, "Business registration referral link")}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-purple-200 dark:border-purple-900 bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 hover:bg-purple-100 text-xs font-bold cursor-pointer"
          >
            <Building2 size={14} />
            <span>Copy Business Link</span>
          </button>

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

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <StatCard
          label="Total Invitations"
          value={referrals.length}
          icon={Users}
          color="blue"
        />
        <StatCard
          label="Direct Partners"
          value={referralDashboard?.summary?.directPartnersCount ?? convertedCount}
          icon={CheckCircle2}
          color="emerald"
        />
        <StatCard
          label="Referred Businesses"
          value={referredBusinesses.length}
          icon={Building2}
          color="amber"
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

      {/* Direct Referred Distributor Partners Section */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Users size={16} className="text-[#004AC6]" />
              <span>Distributor Partners Referred by You</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              All distributor partners who joined using your referral code or were directly onboarded under your node
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-blue-50 dark:bg-blue-950/40 text-[#004AC6] dark:text-blue-300 border border-blue-200 dark:border-blue-800">
            {directPartners.length} Partners
          </span>
        </div>

        {directPartners.length === 0 ? (
          <p className="text-xs text-slate-500 py-4">
            No distributor partners have registered under your referral code yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {directPartners.map((partner) => (
              <div
                key={partner.id}
                className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                      {partner.name}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {partner.email} · {partner.city || "India"}
                    </p>
                  </div>
                  <StatusBadge status={partner.status || "Pending"} />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                  <span className="font-mono font-bold text-[#004AC6]">
                    {partner.code}
                  </span>
                  <span>
                    L{partner.level} · {partner.rank}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Referred Businesses Section */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Building2 size={16} className="text-purple-600" />
              <span>Businesses Registered With Your Referral Code</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Merchant businesses linked to your MLM distributor level for ongoing override tracking
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
            {referredBusinesses.length} Linked
          </span>
        </div>

        {referredBusinesses.length === 0 ? (
          <p className="text-xs text-slate-500 py-4">
            No businesses have registered using your referral code yet. Share your Business Referral Link above to onboard merchants!
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {referredBusinesses.map((biz) => (
              <div
                key={biz.id}
                className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                      {biz.businessName}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {biz.subdomain ? `${biz.subdomain}.studio.localhost` : biz.email}
                    </p>
                  </div>
                  <StatusBadge status={biz.status || "pending"} />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                  <span>{biz.city || "India"}</span>
                  <span className="font-mono font-bold text-purple-600">
                    L{biz.referralLevel ?? 1} · {biz.referralCode}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Product Recommendations & Geometric Pool Commission Tracking */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Share2 size={16} className="text-emerald-600" />
              Product Recommendation Tracking &amp; Pool Commissions
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Track every product you recommended, customer clicks, converted orders, and Pool commissions (r={recTracking?.poolConfig?.decayRatio ?? 0.8}, L1–L{recTracking?.poolConfig?.allowedLevels ?? 1})
            </p>
          </div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold hover:bg-emerald-100"
          >
            Recommend Products <ExternalLink size={12} />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 p-3 bg-slate-50/70 dark:bg-slate-800/40">
            <p className="text-[10px] font-bold uppercase text-slate-400">Recommended SKUs</p>
            <p className="text-lg font-black text-slate-900 dark:text-white mt-0.5">
              {recTracking?.summary?.totalRecommendedProducts ?? 0}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 p-3 bg-slate-50/70 dark:bg-slate-800/40">
            <p className="text-[10px] font-bold uppercase text-slate-400">Customer Clicks</p>
            <p className="text-lg font-black text-blue-600 mt-0.5">
              {recTracking?.summary?.totalClicks ?? 0}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 p-3 bg-slate-50/70 dark:bg-slate-800/40">
            <p className="text-[10px] font-bold uppercase text-slate-400">Orders Generated</p>
            <p className="text-lg font-black text-indigo-600 mt-0.5">
              {recTracking?.summary?.totalOrders ?? 0}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 p-3 bg-slate-50/70 dark:bg-slate-800/40">
            <p className="text-[10px] font-bold uppercase text-slate-400">Pool Commission Earned</p>
            <p className="text-lg font-black text-emerald-600 mt-0.5">
              {formatCurrency(recTracking?.summary?.totalCommissionEarned ?? 0)}
            </p>
          </div>
        </div>

        {(recTracking?.recommendations || []).length === 0 ? (
          <p className="text-xs text-slate-500 py-3">
            No product recommendations tracked yet. Copy a product recommendation link from Browse Products to start tracking clicks and orders.
          </p>
        ) : (
          <div className="overflow-x-auto border border-slate-200/80 dark:border-slate-800 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-950/50 text-[10px] uppercase text-slate-500 font-bold border-b border-slate-200/80 dark:border-slate-800">
                <tr>
                  <th className="px-3.5 py-2.5">Product</th>
                  <th className="px-3.5 py-2.5 text-right">Price</th>
                  <th className="px-3.5 py-2.5 text-right">Pool %</th>
                  <th className="px-3.5 py-2.5 text-right">Clicks</th>
                  <th className="px-3.5 py-2.5 text-right">Orders</th>
                  <th className="px-3.5 py-2.5 text-right">Order Value</th>
                  <th className="px-3.5 py-2.5 text-right">My Commission</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {recTracking?.recommendations.map((rec) => (
                  <tr key={rec._id}>
                    <td className="px-3.5 py-2.5 font-semibold text-slate-900 dark:text-white">
                      {rec.productName}
                    </td>
                    <td className="px-3.5 py-2.5 text-right">{formatCurrency(rec.sellingPrice)}</td>
                    <td className="px-3.5 py-2.5 text-right font-semibold">{rec.commissionPct}%</td>
                    <td className="px-3.5 py-2.5 text-right font-bold text-blue-600">{rec.clicks}</td>
                    <td className="px-3.5 py-2.5 text-right font-bold text-indigo-600">{rec.ordersCount}</td>
                    <td className="px-3.5 py-2.5 text-right">{formatCurrency(rec.totalOrderValue)}</td>
                    <td className="px-3.5 py-2.5 text-right font-extrabold text-emerald-600">
                      {formatCurrency(rec.totalCommissionEarned)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {(recTracking?.commissionRecords || []).length > 0 && (
          <div className="space-y-2 pt-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Recent Recommendation Pool Commission Ledger
            </h3>
            <div className="overflow-x-auto border border-slate-200/80 dark:border-slate-800 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-950/50 text-[10px] uppercase text-slate-500 font-bold border-b border-slate-200/80 dark:border-slate-800">
                  <tr>
                    <th className="px-3.5 py-2">Txn / Order</th>
                    <th className="px-3.5 py-2">Product</th>
                    <th className="px-3.5 py-2">My Level</th>
                    <th className="px-3.5 py-2 text-right">Pool (P)</th>
                    <th className="px-3.5 py-2 text-right">Eff. %</th>
                    <th className="px-3.5 py-2 text-right">Earned (Ci)</th>
                    <th className="px-3.5 py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {recTracking?.commissionRecords.map((entry) => (
                    <tr key={entry._id}>
                      <td className="px-3.5 py-2 font-mono text-[11px]">{entry.transactionId}</td>
                      <td className="px-3.5 py-2 font-medium">{entry.productName || "Product"}</td>
                      <td className="px-3.5 py-2">
                        <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 font-bold">
                          {entry.levelLabel || "L1"}
                        </span>
                      </td>
                      <td className="px-3.5 py-2 text-right">{formatCurrency(entry.poolAmount || 0)}</td>
                      <td className="px-3.5 py-2 text-right">{entry.percentage}%</td>
                      <td className="px-3.5 py-2 text-right font-bold text-emerald-600">
                        {formatCurrency(entry.commissionAmount)}
                      </td>
                      <td className="px-3.5 py-2">
                        <StatusBadge status={entry.status.toLowerCase()} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <ReferralInviteModal open={inviteOpen} onClose={() => setInviteOpen(false)} />
    </div>
  );
}
