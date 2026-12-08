import { useState } from "react";
import { Bell, Save } from "lucide-react";
import toast from "react-hot-toast";
import { useWorkspaceStore } from "../../../stores/useWorkspaceStore";

const EXTRA_ALERTS_KEY = "ilumaa_distributor_notification_prefs";

export default function NotificationSettings() {
  const { settings, updateSettings } = useWorkspaceStore();
  const [emailNotifications, setEmailNotifications] = useState(
    settings.emailNotifications,
  );
  const [smsAlerts, setSmsAlerts] = useState(settings.smsAlerts);

  const [channelPrefs, setChannelPrefs] = useState(() => {
    try {
      const raw = localStorage.getItem(EXTRA_ALERTS_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return {
      newDownlineJoined: true,
      commissionCredited: true,
      kycStatusUpdates: true,
      supportTicketReplies: true,
      weeklyPerformanceDigest: false,
    };
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({ emailNotifications, smsAlerts });
    try {
      localStorage.setItem(EXTRA_ALERTS_KEY, JSON.stringify(channelPrefs));
    } catch {
      // ignore
    }
    toast.success("Notification preferences saved");
  };

  return (
    <form onSubmit={handleSave} className="space-y-5 max-w-4xl">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs space-y-4">
        <div className="flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 flex items-center justify-center border border-amber-100 dark:border-amber-900">
            <Bell size={18} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Communication &amp; Alert Channels
            </h2>
            <p className="text-[11px] text-slate-500">
              Control how you receive dispatch, inventory, and network notifications.
            </p>
          </div>
        </div>

        <div className="space-y-3 text-xs">
          <label className="flex items-center justify-between gap-4 p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700 cursor-pointer">
            <div>
              <p className="font-bold text-slate-900 dark:text-white">
                Email Dispatch &amp; Settlement Digests
              </p>
              <p className="text-[11px] text-slate-500">
                Receive daily EOD shipment summaries and payout receipts via email.
              </p>
            </div>
            <input
              type="checkbox"
              checked={emailNotifications}
              onChange={(e) => setEmailNotifications(e.target.checked)}
              className="w-4 h-4 accent-[#004AC6] cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between gap-4 p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700 cursor-pointer">
            <div>
              <p className="font-bold text-slate-900 dark:text-white">
                SMS Critical Low-Stock Alerts
              </p>
              <p className="text-[11px] text-slate-500">
                Notify warehouse supervisor when fast-moving SKUs drop below threshold.
              </p>
            </div>
            <input
              type="checkbox"
              checked={smsAlerts}
              onChange={(e) => setSmsAlerts(e.target.checked)}
              className="w-4 h-4 accent-[#004AC6] cursor-pointer"
            />
          </label>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs space-y-3">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3">
          MLM Network &amp; Support Triggers
        </h3>

        {[
          {
            key: "newDownlineJoined" as const,
            title: "New Partner Joined Under My Referral",
            desc: "Instant alert when a new distributor or business registers with your referral code.",
          },
          {
            key: "commissionCredited" as const,
            title: "Commission & Override Credits",
            desc: "Get notified when Level 1–4 commissions settle into your distributor wallet.",
          },
          {
            key: "kycStatusUpdates" as const,
            title: "KYC & Compliance Reviews",
            desc: "Receive status updates when SuperAdmin reviews your GSTIN, PAN, or bank proof.",
          },
          {
            key: "supportTicketReplies" as const,
            title: "SuperAdmin Helpdesk Replies",
            desc: "Notify immediately when operations responds to an open support ticket.",
          },
          {
            key: "weeklyPerformanceDigest" as const,
            title: "Weekly Network Volume Summary",
            desc: "Monday morning digest of team PV/GV and top-performing territory hubs.",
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
              checked={Boolean(channelPrefs[item.key])}
              onChange={(e) =>
                setChannelPrefs((prev: Record<string, boolean>) => ({
                  ...prev,
                  [item.key]: e.target.checked,
                }))
              }
              className="w-4 h-4 accent-[#004AC6] cursor-pointer"
            />
          </label>
        ))}
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#004AC6] hover:bg-blue-700 text-white text-xs font-bold shadow-sm cursor-pointer"
        >
          <Save size={15} />
          <span>Save Alert Preferences</span>
        </button>
      </div>
    </form>
  );
}
