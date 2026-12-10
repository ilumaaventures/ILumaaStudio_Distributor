import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  Eye,
  EyeOff,
  KeyRound,
  Laptop,
  Loader2,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import toast from "react-hot-toast";
import { useAppDispatch } from "../../../redux/store";
import { logoutUser } from "../../../redux/authActions";
import {
  changeAccountPassword,
  deactivateUserAccount,
  getSecuritySettings,
  revokeSession,
  updateSecuritySettings,
  type ActiveSession,
} from "../../../api/settingsApi";
import { extractApiError } from "../../../api/baseApi";

export default function SecuritySettings() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  // Loading states
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updating2FA, setUpdating2FA] = useState(false);
  const [updatingTimeout, setUpdatingTimeout] = useState(false);
  const [updatingSingleSession, setUpdatingSingleSession] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [deactivating, setDeactivating] = useState(false);

  // Security policies & sessions
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [sessionTimeout, setSessionTimeout] = useState("30");
  const [singleSessionOnly, setSingleSessionOnly] = useState(false);
  const [activeSessions, setActiveSessions] = useState<ActiveSession[]>([]);

  // Password change state
  const [changingPassword, setChangingPassword] = useState(false);
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  // Danger zone modal
  const [openDeactivateModal, setOpenDeactivateModal] = useState(false);
  const [deactivateConfirmText, setDeactivateConfirmText] = useState("");

  useEffect(() => {
    let active = true;
    getSecuritySettings()
      .then((res) => {
        if (!active || !res?.success || !res?.data) return;
        setTwoFactorEnabled(Boolean(res.data.twoFactorEnabled));
        setSessionTimeout(res.data.sessionTimeout || "30");
        setSingleSessionOnly(Boolean(res.data.singleSessionOnly));
        setActiveSessions(res.data.activeSessions || []);
      })
      .catch((err) => {
        if (active) {
          toast.error(extractApiError(err, "Failed to load security preferences"));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleRefreshSessions = useCallback(async () => {
    try {
      setRefreshing(true);
      const res = await getSecuritySettings();
      if (res?.success && res?.data) {
        setTwoFactorEnabled(Boolean(res.data.twoFactorEnabled));
        setSessionTimeout(res.data.sessionTimeout || "30");
        setSingleSessionOnly(Boolean(res.data.singleSessionOnly));
        setActiveSessions(res.data.activeSessions || []);
      }
    } catch (err) {
      toast.error(extractApiError(err, "Failed to refresh sessions"));
    } finally {
      setRefreshing(false);
    }
  }, []);

  const handleToggle2FA = async () => {
    const nextVal = !twoFactorEnabled;
    try {
      setUpdating2FA(true);
      const res = await updateSecuritySettings({ twoFactorEnabled: nextVal });
      if (res?.success) {
        setTwoFactorEnabled(nextVal);
        toast.success(`2FA ${nextVal ? "Enabled" : "Disabled"}`);
      }
    } catch (err) {
      toast.error(
        extractApiError(err, "Failed to update Two-Factor Authentication"),
      );
    } finally {
      setUpdating2FA(false);
    }
  };

  const handleChangeSessionTimeout = async (newTimeout: string) => {
    const prev = sessionTimeout;
    try {
      setSessionTimeout(newTimeout);
      setUpdatingTimeout(true);
      const res = await updateSecuritySettings({ sessionTimeout: newTimeout });
      if (res?.success) {
        toast.success("Inactivity timer updated!");
      }
    } catch (err) {
      setSessionTimeout(prev);
      toast.error(extractApiError(err, "Failed to update session timeout"));
    } finally {
      setUpdatingTimeout(false);
    }
  };

  const handleToggleSingleSession = async () => {
    const nextVal = !singleSessionOnly;
    try {
      setUpdatingSingleSession(true);
      const res = await updateSecuritySettings({ singleSessionOnly: nextVal });
      if (res?.success) {
        setSingleSessionOnly(nextVal);
        if (res.data?.activeSessions) {
          setActiveSessions(res.data.activeSessions);
        }
        toast.success(
          `Single session enforcement ${nextVal ? "enabled" : "disabled"}`,
        );
      }
    } catch (err) {
      toast.error(extractApiError(err, "Failed to update single session policy"));
    } finally {
      setUpdatingSingleSession(false);
    }
  };

  const handleRevokeSession = async (sessionId: string) => {
    try {
      setRevokingId(sessionId);
      const res = await revokeSession(sessionId);
      if (res?.success) {
        setActiveSessions((prev) =>
          prev.filter((s) => s.id !== sessionId && s.sessionId !== sessionId),
        );
        toast.success("Session revoked successfully!");
      }
    } catch (err) {
      toast.error(extractApiError(err, "Failed to revoke session"));
    } finally {
      setRevokingId(null);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordForm.currentPassword || !passwordForm.newPassword) {
      toast.error("Please enter both current and new password.");
      return;
    }
    if (passwordForm.newPassword.length < 6) {
      toast.error("New password must be at least 6 characters long.");
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error("New password and confirmation do not match.");
      return;
    }

    try {
      setChangingPassword(true);
      const res = await changeAccountPassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      if (res?.success !== false) {
        toast.success(res?.message || "Password updated successfully!");
        setPasswordForm({
          currentPassword: "",
          newPassword: "",
          confirmPassword: "",
        });
      }
    } catch (err) {
      toast.error(extractApiError(err, "Failed to update password"));
    } finally {
      setChangingPassword(false);
    }
  };

  const handleDeactivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (deactivateConfirmText.trim().toUpperCase() !== "DEACTIVATE") {
      toast.error('Please type "DEACTIVATE" to confirm account deactivation');
      return;
    }

    try {
      setDeactivating(true);
      const res = await deactivateUserAccount("DEACTIVATE");
      if (res?.success) {
        toast.success("Your distributor account has been deactivated.");
        setOpenDeactivateModal(false);
        await dispatch(logoutUser());
        navigate("/login");
      }
    } catch (err) {
      toast.error(extractApiError(err, "Failed to deactivate account"));
    } finally {
      setDeactivating(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-12 shadow-2xs flex flex-col items-center justify-center space-y-3 max-w-4xl">
        <Loader2 size={32} className="text-emerald-600 animate-spin" />
        <p className="text-xs font-bold text-slate-500">
          Loading security policies and recognized sessions...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* 2FA & Session Timeout Security */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-6 shadow-2xs space-y-6">
        <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 rounded-2xl">
            <ShieldCheck size={22} />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              Advanced Protection &amp; Session Policy
            </h2>
            <p className="text-xs text-slate-500 font-semibold mt-0.5">
              Two-factor authentication and session inactivity settings.
            </p>
          </div>
        </div>

        {/* Two-Factor Authentication (2FA) */}
        <div className="p-4 bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/50 rounded-2xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-400 rounded-xl shrink-0">
              <Smartphone size={20} />
            </div>
            <div>
              <h4 className="text-xs font-extrabold text-slate-800 dark:text-white">
                Two-Factor Authentication (2FA)
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold mt-0.5">
                Require a verification code sent to your email or authenticator during login.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={updating2FA}
            onClick={() => void handleToggle2FA()}
            aria-label="Toggle Two-Factor Authentication"
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out disabled:opacity-50 ${
              twoFactorEnabled ? "bg-emerald-600" : "bg-slate-200 dark:bg-slate-700"
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                twoFactorEnabled ? "translate-x-5" : "translate-x-0"
              }`}
            />
          </button>
        </div>

        {/* Session Inactivity Timeout & Single Session Enforcement */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
              Auto Logout Inactivity Timer
            </label>
            <select
              value={sessionTimeout}
              disabled={updatingTimeout}
              onChange={(e) => void handleChangeSessionTimeout(e.target.value)}
              className="w-full px-4 py-3 text-xs font-bold border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-cyan-600 transition bg-white dark:bg-slate-800 text-slate-900 dark:text-white cursor-pointer disabled:opacity-50"
            >
              <option value="15">15 Minutes of Inactivity</option>
              <option value="30">30 Minutes of Inactivity</option>
              <option value="60">1 Hour of Inactivity</option>
              <option value="never">Never Auto-Logout</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
              Single Session Concurrent Enforcement
            </label>
            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl flex items-center justify-between gap-3">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                Limit to 1 active session per user
              </span>
              <button
                type="button"
                disabled={updatingSingleSession}
                onClick={() => void handleToggleSingleSession()}
                aria-label="Toggle Single Session Enforcement"
                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors disabled:opacity-50 ${
                  singleSessionOnly ? "bg-cyan-600" : "bg-slate-300 dark:bg-slate-600"
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-2xs transition ${
                    singleSessionOnly ? "translate-x-4" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Password Management */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-6 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 rounded-xl">
              <KeyRound size={18} />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Change Account Password
              </h3>
              <p className="text-[11px] text-slate-500">
                Update your distributor portal sign-in password securely.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowPasswords((v) => !v)}
            className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
          >
            {showPasswords ? <EyeOff size={13} /> : <Eye size={13} />}
            <span>{showPasswords ? "Hide" : "Show"}</span>
          </button>
        </div>

        <form onSubmit={handleChangePassword} className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1.5">
              Current Password *
            </label>
            <input
              type={showPasswords ? "text" : "password"}
              value={passwordForm.currentPassword}
              onChange={(e) =>
                setPasswordForm((p) => ({ ...p, currentPassword: e.target.value }))
              }
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 outline-none focus:border-[#004AC6]"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1.5">
              New Password *
            </label>
            <input
              type={showPasswords ? "text" : "password"}
              value={passwordForm.newPassword}
              onChange={(e) =>
                setPasswordForm((p) => ({ ...p, newPassword: e.target.value }))
              }
              placeholder="Min 6 characters"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 outline-none focus:border-[#004AC6]"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1.5">
              Confirm Password *
            </label>
            <input
              type={showPasswords ? "text" : "password"}
              value={passwordForm.confirmPassword}
              onChange={(e) =>
                setPasswordForm((p) => ({ ...p, confirmPassword: e.target.value }))
              }
              placeholder="Repeat password"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 outline-none focus:border-[#004AC6]"
            />
          </div>

          <div className="sm:col-span-3 flex justify-end pt-1">
            <button
              type="submit"
              disabled={changingPassword}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#004AC6] hover:bg-blue-700 text-white text-xs font-bold shadow-2xs transition cursor-pointer disabled:opacity-60"
            >
              {changingPassword ? (
                <>
                  <Loader2 size={13} className="animate-spin" />
                  <span>Updating Password...</span>
                </>
              ) : (
                <span>Update Password</span>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Active Login Sessions */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-6 shadow-2xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Laptop size={18} className="text-cyan-600" />
            Active Recognized Login Sessions ({activeSessions.length})
          </h3>
          <button
            type="button"
            disabled={refreshing}
            onClick={() => void handleRefreshSessions()}
            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-400 hover:text-slate-600 transition cursor-pointer disabled:opacity-50"
            title="Refresh sessions"
          >
            <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
          </button>
        </div>

        <div className="space-y-3">
          {activeSessions.length === 0 ? (
            <div className="py-6 text-center text-xs font-semibold text-slate-400">
              No recognized active sessions found.
            </div>
          ) : (
            activeSessions.map((sess) => {
              const sessId = sess.id || sess.sessionId || "";
              return (
                <div
                  key={sessId}
                  className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 rounded-2xl flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0">
                      <Laptop size={20} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-extrabold text-slate-900 dark:text-white text-xs truncate">
                          {sess.device || "Browser (Device)"}
                        </h4>
                        {sess.isCurrent && (
                          <span className="bg-emerald-50 text-emerald-700 font-bold px-2 py-0.5 rounded text-[9px] border border-emerald-100">
                            Current Device
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 font-medium mt-0.5">
                        IP: {sess.ip || "127.0.0.1"} · {sess.lastActive || "Active"}
                      </p>
                    </div>
                  </div>

                  {!sess.isCurrent && sessId && (
                    <button
                      type="button"
                      disabled={revokingId === sessId}
                      onClick={() => void handleRevokeSession(sessId)}
                      className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900 text-rose-600 hover:bg-rose-50 font-bold text-xs rounded-xl transition flex items-center gap-1 cursor-pointer disabled:opacity-50 shrink-0"
                    >
                      {revokingId === sessId ? (
                        <>
                          <Loader2 size={13} className="animate-spin" /> Revoking...
                        </>
                      ) : (
                        <>
                          <LogOut size={13} /> Revoke
                        </>
                      )}
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Danger Zone */}
      <div className="bg-rose-50/60 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/60 rounded-3xl p-6 space-y-4">
        <div className="flex items-start gap-4">
          <div className="p-3 bg-rose-100 dark:bg-rose-950/60 text-rose-600 rounded-2xl shrink-0">
            <AlertTriangle size={24} />
          </div>
          <div className="space-y-2 flex-1">
            <h3 className="text-base font-extrabold text-rose-900 dark:text-rose-200">
              Danger Zone — Deactivate Account
            </h3>
            <p className="text-xs text-rose-700 dark:text-rose-300 leading-relaxed font-semibold">
              Deactivating your distributor account will temporarily disable referral attribution, warehouse dispatches, and portal access. Your commission ledger and network history remain archived.
            </p>
            <button
              type="button"
              onClick={() => setOpenDeactivateModal(true)}
              className="mt-2 px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs transition cursor-pointer shadow-sm"
            >
              Deactivate Account
            </button>
          </div>
        </div>
      </div>

      {/* Deactivate Safeguard Modal */}
      {openDeactivateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-md shadow-2xl p-6 border border-slate-100 dark:border-slate-800 space-y-5">
            <div className="flex items-center gap-3 text-rose-600 border-b border-slate-100 dark:border-slate-800 pb-3">
              <AlertTriangle size={22} />
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Confirm Deactivation
              </h3>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 font-semibold leading-relaxed">
              This action will place your distributor profile into inactive mode. Type{" "}
              <strong>DEACTIVATE</strong> below to proceed:
            </p>

            <form onSubmit={handleDeactivate} className="space-y-4">
              <input
                type="text"
                value={deactivateConfirmText}
                onChange={(e) => setDeactivateConfirmText(e.target.value)}
                placeholder='Type "DEACTIVATE"'
                className="w-full px-4 py-2.5 text-xs font-mono font-bold uppercase border border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl outline-none focus:border-rose-600"
                required
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  disabled={deactivating}
                  onClick={() => {
                    setOpenDeactivateModal(false);
                    setDeactivateConfirmText("");
                  }}
                  className="px-4 py-2 text-xs font-bold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    deactivating ||
                    deactivateConfirmText.trim().toUpperCase() !== "DEACTIVATE"
                  }
                  className="px-5 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow-sm transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {deactivating ? (
                    <>
                      <Loader2 size={13} className="animate-spin" /> Deactivating...
                    </>
                  ) : (
                    "Confirm Deactivation"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
