import { useState } from "react";
import { Headset, Send } from "lucide-react";
import Modal from "../common/Modal";
import { supportTicketSchema } from "../../schemas/distributorSchemas";
import { useSubmitSupportTicketMutation } from "../../hooks/queries/useDistributorQueries";
import type { SupportTicketPayload } from "../../types/distributor";

interface SupportModalProps {
  open: boolean;
  onClose: () => void;
}

export default function SupportModal({ open, onClose }: SupportModalProps) {
  const submitMutation = useSubmitSupportTicketMutation();
  const [form, setForm] = useState<SupportTicketPayload>({
    subject: "",
    category: "Orders & Dispatch",
    priority: "Medium",
    description: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = supportTicketSchema.safeParse(form);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      parsed.error.issues.forEach((iss) => {
        const key = String(iss.path[0] || "form");
        nextErrors[key] = iss.message;
      });
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    await submitMutation.mutateAsync(parsed.data);
    setForm({
      subject: "",
      category: "Orders & Dispatch",
      priority: "Medium",
      description: "",
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Distributor Partner Support Desk"
      subtitle="Submit operational tickets directly to ILUMAA Central Dispatch & Finance"
    >
      <form id="support-ticket-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="p-3 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/50 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#004AC6] text-white flex items-center justify-center shrink-0">
            <Headset size={18} />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-900 dark:text-white">
              Priority SLA: Under 2 Hours
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Hotline: +91 1800-120-4500 · Email: dispatch@ilumaa.com
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Department / Category
            </label>
            <select
              value={form.category}
              onChange={(e) =>
                setForm({
                  ...form,
                  category: e.target.value as SupportTicketPayload["category"],
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
            >
              <option value="Orders & Dispatch">Orders & Dispatch</option>
              <option value="Inventory Sync">Inventory Sync</option>
              <option value="Wallet & Payouts">Wallet & Payouts</option>
              <option value="Network & MLM">Network & MLM</option>
              <option value="Technical Issue">Technical Issue</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Urgency Level
            </label>
            <select
              value={form.priority}
              onChange={(e) =>
                setForm({
                  ...form,
                  priority: e.target.value as SupportTicketPayload["priority"],
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Urgent">Urgent</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
            Ticket Subject
          </label>
          <input
            type="text"
            value={form.subject}
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
            placeholder="e.g. Delayed linehaul waybill BLU-8849201"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
          />
          {errors.subject && (
            <p className="text-[11px] font-semibold text-rose-600 mt-1">
              {errors.subject}
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
            Detailed Description
          </label>
          <textarea
            rows={4}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Provide order numbers, SKU codes, or payout reference IDs..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
          />
          {errors.description && (
            <p className="text-[11px] font-semibold text-rose-600 mt-1">
              {errors.description}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitMutation.isPending}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#004AC6] hover:bg-blue-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            <Send size={13} />
            <span>
              {submitMutation.isPending ? "Submitting..." : "Submit Ticket"}
            </span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
