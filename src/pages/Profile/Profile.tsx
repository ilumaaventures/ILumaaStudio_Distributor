import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  Bell,
  Building2,
  Camera,
  Copy,
  Edit,
  GitBranch,
  Loader2,
  Lock,
  LogOut,
  ShieldCheck,
  User,
} from "lucide-react";
import toast from "react-hot-toast";
import { getMyDistributorProfileService } from "../../api/authApi";
import { logoutUser } from "../../redux/authActions";
import { useAppDispatch, useAppSelector } from "../../redux/store";
import EditProfileModal from "./EditProfileModal";
import SecuritySettings from "../System/settings/SecuritySettings";
import NotificationSettings from "../System/settings/NotificationSettings";

const VALID_TABS = ["overview", "security", "preferences"] as const;
type ProfileTab = (typeof VALID_TABS)[number];

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row justify-between py-2 border-b border-slate-50 dark:border-slate-800/80 last:border-b-0 text-xs gap-1">
      <span className="font-semibold text-slate-500">{label}</span>
      <span className="font-bold text-slate-900 dark:text-white sm:text-right break-words">
        {value || "—"}
      </span>
    </div>
  );
}

export default function Profile() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAppSelector((state) => state.auth);

  const rawTab = searchParams.get("profileTab");
  const activeTab: ProfileTab =
    rawTab && (VALID_TABS as readonly string[]).includes(rawTab)
      ? (rawTab as ProfileTab)
      : "overview";

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [liveDist, setLiveDist] = useState<Record<string, unknown> | null>(null);

  const loadDistributorProfile = useCallback(async () => {
    try {
      const res = await getMyDistributorProfileService();
      if (res?.distributor) {
        setLiveDist(res.distributor);
      }
    } catch {
      // Fallback to Redux user state
    } finally {
      setLoadingProfile(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getMyDistributorProfileService()
      .then((res) => {
        if (active && res?.distributor) {
          setLiveDist(res.distributor);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingProfile(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleTabChange = (nextTab: ProfileTab) => {
    if (nextTab === "overview") {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete("profileTab");
      setSearchParams(nextParams);
    } else {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.set("profileTab", nextTab);
      setSearchParams(nextParams);
    }
  };

  const handleLogout = () => {
    dispatch(logoutUser());
    navigate("/login");
  };

  const displayName = String(liveDist?.name || user?.name || "Distributor Partner");
  const displayEmail = String(liveDist?.email || user?.email || "—");
  const displayPhone = String(liveDist?.phone || user?.phone || "—");
  const displayAvatar = String(user?.avatar || "");
  const distributorCode = String(
    liveDist?.distributorCode || liveDist?.code || user?.distributorId || "DIST-HUB",
  );
  const referralCode = String(
    liveDist?.ownReferralCode || liveDist?.referralCode || user?.referralCode || "",
  );
  const kycStatus = String(
    liveDist?.rawKycStatus || liveDist?.kycStatus || user?.kycStatus || "PENDING",
  ).toUpperCase();
  const rank = String(liveDist?.rank || user?.rank || "Distributor Partner");
  const distributorType = String(liveDist?.distributorType || "BUSINESS");
  const businessName = String(
    liveDist?.businessName ||
      user?.businessProfile?.legal_business_name ||
      user?.distributorProfile?.warehouseName ||
      "—",
  );
  const region = String(
    liveDist?.region || liveDist?.zone || user?.distributorProfile?.warehouseLocation || "—",
  );
  const addressObj = (liveDist?.address || {}) as Record<string, unknown>;

  const copyText = (value: string, label: string) => {
    if (!value) return;
    navigator.clipboard.writeText(value);
    toast.success(`${label} copied!`);
  };

  const kycPillClass =
    kycStatus === "APPROVED" || kycStatus === "VERIFIED"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : kycStatus === "SUBMITTED"
        ? "bg-blue-50 text-blue-700 border-blue-200"
        : kycStatus === "REJECTED"
          ? "bg-rose-50 text-rose-700 border-rose-200"
          : "bg-amber-50 text-amber-700 border-amber-200";

  return (
    <div className="space-y-6">
      {/* Executive Hero Banner Card (Matching Dashboard Profile.jsx) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs overflow-hidden">
        <div className="h-28 w-full bg-slate-100 dark:bg-slate-800/70 relative" />

        <div className="px-6 pb-6 relative flex flex-col md:flex-row md:items-end justify-between gap-4 -mt-10">
          <div className="flex items-end gap-4">
            {/* Avatar with Hover Edit Trigger */}
            <div className="relative group w-20 h-20 rounded-2xl border-4 border-white dark:border-slate-900 bg-indigo-50 dark:bg-slate-800 shadow-md flex items-center justify-center overflow-hidden shrink-0">
              {displayAvatar ? (
                <img
                  src={displayAvatar}
                  alt={displayName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <User size={34} className="text-[#004AC6] dark:text-indigo-400" />
              )}
              <button
                type="button"
                onClick={() => setIsEditModalOpen(true)}
                title="Update profile details"
                className="absolute inset-0 bg-slate-900/50 text-white flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer text-[10px] font-bold"
              >
                <Camera size={16} />
                <span>Edit</span>
              </button>
            </div>

            <div className="space-y-1 mb-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                  {displayName}
                </h1>
                <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider">
                  {user?.isActive !== false ? "Active Account" : "Inactive"}
                </span>
                <span className="bg-blue-50 text-blue-700 border border-blue-100 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider">
                  Role: {(user?.role || "DISTRIBUTOR").toUpperCase()}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${kycPillClass}`}
                >
                  KYC: {kycStatus}
                </span>
              </div>

              <p className="text-xs text-slate-500 font-medium">
                Email: <strong className="text-slate-800 dark:text-slate-200">{displayEmail}</strong> • Phone:{" "}
                <strong className="text-slate-800 dark:text-slate-200">{displayPhone}</strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/kyc"
              className="bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 px-4 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <ShieldCheck size={14} className="text-indigo-600" />
              KYC Verification
            </Link>

            <button
              type="button"
              onClick={() => setIsEditModalOpen(true)}
              className="bg-[#004AC6] hover:bg-[#003EA8] text-white px-4 py-2 rounded-xl text-xs font-semibold shadow-2xs transition flex items-center gap-1.5 cursor-pointer"
            >
              <Edit size={14} /> Edit Profile
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 px-4 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut size={14} /> Logout
            </button>
          </div>
        </div>
      </div>

      {/* Tab Selection Bar */}
      <div className="flex flex-wrap gap-2 text-xs font-bold text-slate-500 bg-white dark:bg-slate-900 p-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs">
        <button
          type="button"
          onClick={() => handleTabChange("overview")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl transition cursor-pointer ${
            activeTab === "overview"
              ? "bg-[#004AC6] text-white shadow-2xs"
              : "hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
          }`}
        >
          <User size={15} /> Profile Overview
        </button>

        <button
          type="button"
          onClick={() => handleTabChange("security")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl transition cursor-pointer ${
            activeTab === "security"
              ? "bg-[#004AC6] text-white shadow-2xs"
              : "hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
          }`}
        >
          <Lock size={15} /> Security &amp; Credentials
        </button>

        <button
          type="button"
          onClick={() => handleTabChange("preferences")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl transition cursor-pointer ${
            activeTab === "preferences"
              ? "bg-[#004AC6] text-white shadow-2xs"
              : "hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
          }`}
        >
          <Bell size={15} /> Notification Preferences
        </button>
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === "overview" && (
        <>
          {loadingProfile ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-10 flex items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 size={16} className="animate-spin" />
              <span>Loading distributor profile...</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {/* Card 1: Personal & Contact */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div className="flex items-center gap-2">
                    <User size={16} className="text-[#004AC6]" />
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                      Personal &amp; Contact
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsEditModalOpen(true)}
                    className="text-[11px] font-bold text-[#004AC6] hover:underline cursor-pointer"
                  >
                    Edit
                  </button>
                </div>

                <div>
                  <InfoRow label="Full Name" value={displayName} />
                  <InfoRow label="Email Address" value={displayEmail} />
                  <InfoRow label="Mobile Number" value={displayPhone} />
                  <InfoRow label="Partner Type" value={distributorType} />
                  <InfoRow label="Portal Rank" value={rank} />
                </div>
              </div>

              {/* Card 2: Territory & Hub */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs space-y-3">
                <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <Building2 size={16} className="text-emerald-600" />
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Territory &amp; Distribution Hub
                  </h2>
                </div>

                <div>
                  <InfoRow
                    label="Distributor ID"
                    value={
                      <span className="font-mono text-[#004AC6]">{distributorCode}</span>
                    }
                  />
                  <InfoRow label="Business / Hub Name" value={businessName} />
                  <InfoRow label="Territory Zone" value={region} />
                  <InfoRow
                    label="City / State"
                    value={
                      [addressObj.city, addressObj.state]
                        .filter(Boolean)
                        .join(", ") || "—"
                    }
                  />
                  <InfoRow
                    label="PIN Code"
                    value={String(addressObj.pincode || "—")}
                  />
                </div>
              </div>

              {/* Card 3: Referral & Compliance */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs space-y-3">
                <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <GitBranch size={16} className="text-indigo-600" />
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Network &amp; Compliance
                  </h2>
                </div>

                <div>
                  <InfoRow
                    label="My Referral Code"
                    value={
                      referralCode ? (
                        <button
                          type="button"
                          onClick={() => copyText(referralCode, "Referral code")}
                          className="inline-flex items-center gap-1.5 font-mono text-indigo-600 hover:underline cursor-pointer"
                        >
                          <span>{referralCode}</span>
                          <Copy size={12} />
                        </button>
                      ) : (
                        "—"
                      )
                    }
                  />
                  <InfoRow
                    label="KYC Status"
                    value={
                      <span className="uppercase">{kycStatus}</span>
                    }
                  />
                  <InfoRow
                    label="Target Tier"
                    value={String(liveDist?.targetTier || "—")}
                  />
                  <InfoRow
                    label="Onboarding Mode"
                    value={String(liveDist?.onboardingMode || "DIRECT")}
                  />
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* TAB 2: SECURITY */}
      {activeTab === "security" && <SecuritySettings />}

      {/* TAB 3: PREFERENCES */}
      {activeTab === "preferences" && <NotificationSettings />}

      {/* Basic Info Edit Modal (Matching Dashboard EditProfileModel.jsx) */}
      <EditProfileModal
        key={`${isEditModalOpen}-${displayName}-${displayEmail}-${displayPhone}`}
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        user={{
          name: displayName,
          email: displayEmail === "—" ? "" : displayEmail,
          phone: displayPhone === "—" ? "" : displayPhone,
          avatar: displayAvatar,
          role: user?.role || "distributor",
        }}
        onSaveSuccess={() => void loadDistributorProfile()}
      />
    </div>
  );
}
