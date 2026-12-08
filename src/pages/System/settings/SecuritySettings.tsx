import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  KeyRound,
  LogOut,
  Mail,
  Shield,
  ShieldAlert,
  Smartphone,
} from "lucide-react";
import toast from "react-hot-toast";
import { useAppDispatch, useAppSelector } from "../../../redux/store";
import { logoutUser } from "../../../redux/authActions";
import { forgotPassword } from "../../../api/authApi";
import { extractApiError } from "../../../api/baseApi";

const SECURITY_PREFS_KEY = "ilumaa_distributor_security_prefs";

export default function SecuritySettings() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { user } = useAppSelector((state) => state.auth);

  const [sendingReset, setSendingReset] = useState(false);
  const [prefs, setPrefs] = useState(() => {
    try {
      const raw = localStorage.getItem(SECURITY_PREFS_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore storage errors
    }
    return {
      loginEmailAlerts: true,
      payoutOtpRequired: true,
      sessionTimeoutGuard: true,
    };
  });

  const togglePref = (key: keyof typeof prefs) => {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    try {
      localStorage.setItem(SECURITY_PREFS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    toast.success("Security preference updated");
  };

  const handleSendPasswordReset = async () => {
    if (!user?.email) {
      navigate("/forgot-password");
      return;
    }
    try {
      setSendingReset(true);
      await forgotPassword(user.email);
      toast.success(`Password reset OTP sent to ${user.email}`);
      navigate(`/forgot-password?email=${encodeURIComponent(user.email)}`);
    } catch (err) {
      toast.error(extractApiError(err, "Unable to initiate password reset."));
    } finally {
      setSendingReset(false);
    }
  };

  const handleSignOut = () => {
    dispatch(logoutUser());
    navigate("/login");
  };

  return (
    <div className="space-y-5 max-w-4xl">
      {/* Account Security Summary */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-cyan-50 dark:bg-cyan-950/40 text-cyan-600 flex items-center justify-center border border-cyan-100 dark:border-cyan-900">
              <Shield size={18} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Authentication &amp; Password Controls
              </h2>
              <p className="text-[11px] text-slate-500">
                Manage login credentials, OTP verification, and active portal sessions.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 size={12} /> Account Active
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Mail size={16} className="text-slate-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] text-slate-500 font-semibold">Primary Login Email</p>
                <p className="font-bold text-slate-900 dark:text-white truncate">
                  {user?.email || "Not set"}
                </p>
              </div>
            </div>
            <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md shrink-0">
              Verified
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Smartphone size={16} className="text-slate-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] text-slate-500 font-semibold">Registered Mobile</p>
                <p className="font-bold text-slate-900 dark:text-white truncate">
                  {user?.phone || "Not linked"}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div>
            <p className="text-xs font-bold text-slate-900 dark:text-white">
              Reset Portal Password
            </p>
            <p className="text-[11px] text-slate-500">
              Send a 6-digit OTP to your registered email to update your password securely.
            </p>
          </div>
          <button
            type="button"
            disabled={sendingReset}
            onClick={() => void handleSendPasswordReset()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer disabled:opacity-60"
          >
            <KeyRound size={14} />
            <span>{sendingReset ? "Sending OTP..." : "Change Password via OTP"}</span>
          </button>
        </div>
      </div>

      {/* Security Policies */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs space-y-3">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3">
          Session &amp; Payout Protection
        </h3>

        {[
          {
            key: "loginEmailAlerts" as const,
            title: "New Device Sign-In Alerts",
            desc: "Notify your registered email whenever your distributor account signs in.",
          },
          {
            key: "payoutOtpRequired" as const,
            title: "Bank & Wallet Withdrawal Safeguard",
            desc: "Require confirmation before initiating wholesale commission withdrawals.",
          },
          {
            key: "sessionTimeoutGuard" as const,
            title: "Auto-Lock Idle Portal Sessions",
            desc: "Protect financial ledgers and downline data when inactive.",
          },
        ].map((item) => (
          <label
            key={item.key}
            className="flex items-center justify-between gap-4 p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700 cursor-pointer text-xs"
          >
            <div>
              <p className="font-bold text-slate-900 dark:text-white">{item.title}</p>
              <p className="text-[11px] text-slate-500">{item.desc}</p>
            </div>
            <input
              type="checkbox"
              checked={Boolean(prefs[item.key])}
              onChange={() => togglePref(item.key)}
              className="w-4 h-4 accent-[#004AC6] cursor-pointer"
            />
          </label>
        ))}
      </div>

      {/* Active Session Sign Out */}
      <div className="bg-rose-50/60 dark:bg-rose-950/20 rounded-2xl border border-rose-200/80 dark:border-rose-900/60 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <ShieldAlert size={18} className="text-rose-600 shrink-0" />
          <div>
            <p className="text-xs font-bold text-slate-900 dark:text-white">
              End Current Portal Session
            </p>
            <p className="text-[11px] text-slate-500">
              Sign out from this browser and clear local authentication tokens.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition cursor-pointer"
        >
          <LogOut size={14} /> Sign Out
        </button>
      </div>
    </div>
  );
}
