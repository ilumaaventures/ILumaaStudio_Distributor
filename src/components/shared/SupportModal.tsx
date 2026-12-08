import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  Bug,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  FileText,
  Headset,
  HelpCircle,
  KeyRound,
  Loader2,
  MessageSquare,
  Package,
  Send,
  ShoppingBag,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { supportTicketSchema } from "../../schemas/distributorSchemas";
import {
  useMySupportTicketsQuery,
  useSubmitSupportTicketMutation,
} from "../../hooks/queries/useDistributorQueries";
import { systemApi } from "../../api/distributorApi";
import { useAppSelector } from "../../redux/store";
import type { SupportTicketPayload } from "../../types/distributor";

interface SupportModalProps {
  open: boolean;
  onClose: () => void;
}

const CATEGORIES: Array<{
  id: SupportTicketPayload["category"];
  label: string;
  desc: string;
  placeholder: string;
  icon: typeof Headset;
}> = [
  {
    id: "technical_issue",
    label: "Technical Issue",
    desc: "Portal bugs, sync errors, or access issues",
    placeholder: "e.g., Unable to generate referral URL or sync stock",
    icon: Bug,
  },
  {
    id: "order_issue",
    label: "Orders & Dispatch",
    desc: "Waybill, courier pickup, or delivery delays",
    placeholder: "e.g., Delayed linehaul waybill BLU-8849201",
    icon: ShoppingBag,
  },
  {
    id: "billing_payment",
    label: "Billing & Payouts",
    desc: "Wallet settlements, TDS, or commission ledger",
    placeholder: "e.g., Commission payout discrepancy for cycle...",
    icon: CreditCard,
  },
  {
    id: "product_inquiry",
    label: "Inventory & SKUs",
    desc: "Catalog allocation, pricing, or stock levels",
    placeholder: "e.g., Requesting restock allocation for SKU...",
    icon: Package,
  },
  {
    id: "account_management",
    label: "Network & KYC",
    desc: "MLM tree placement, profile, or KYC review",
    placeholder: "e.g., Need assistance with KYC verification or downline",
    icon: KeyRound,
  },
  {
    id: "general_enquiry",
    label: "General Enquiry",
    desc: "Platform guidance, policies, or feedback",
    placeholder: "e.g., Question regarding regional hub eligibility",
    icon: HelpCircle,
  },
];

const PRIORITIES: Array<{
  id: SupportTicketPayload["priority"];
  label: string;
  desc: string;
  dot: string;
  color: string;
}> = [
  {
    id: "low",
    label: "Low",
    desc: "Routine query",
    dot: "bg-slate-400",
    color: "text-slate-600 dark:text-slate-300",
  },
  {
    id: "medium",
    label: "Medium",
    desc: "Standard SLA",
    dot: "bg-blue-500",
    color: "text-blue-600 dark:text-blue-400",
  },
  {
    id: "high",
    label: "High",
    desc: "Affects operations",
    dot: "bg-amber-500",
    color: "text-amber-600 dark:text-amber-400",
  },
  {
    id: "urgent",
    label: "Urgent",
    desc: "Critical blocker",
    dot: "bg-rose-500",
    color: "text-rose-600 dark:text-rose-400",
  },
];

export default function SupportModal({ open, onClose }: SupportModalProps) {
  const { user } = useAppSelector((state) => state.auth);
  const submitMutation = useSubmitSupportTicketMutation();
  const {
    data: myTickets = [],
    isLoading: loadingTickets,
    refetch: refetchTickets,
  } = useMySupportTicketsQuery(open);

  const [tab, setTab] = useState<"create" | "history">("create");
  const [form, setForm] = useState<SupportTicketPayload>({
    subject: "",
    category: "technical_issue",
    priority: "medium",
    referenceId: "",
    description: "",
  });
  const [attachments, setAttachments] = useState<
    Array<{ url: string; fileName: string; fileType: string }>
  >([]);
  const [uploading, setUploading] = useState(false);
  const [submittedTicketId, setSubmittedTicketId] = useState<string | null>(
    null,
  );
  const [copied, setCopied] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitMutation.isPending) {
        setSubmittedTicketId(null);
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose, submitMutation.isPending]);

  if (!open || typeof document === "undefined") return null;

  const selectedCategory =
    CATEGORIES.find((c) => c.id === form.category) || CATEGORIES[0];

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Attachment must be under 10MB");
      return;
    }
    try {
      setUploading(true);
      const uploaded = await systemApi.uploadSupportFile(file);
      setAttachments((prev) => [...prev, uploaded]);
      toast.success(`Attached ${uploaded.fileName}`);
    } catch {
      toast.error("Failed to upload attachment");
    } finally {
      setUploading(false);
    }
  };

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
    const res = await submitMutation.mutateAsync({
      ...parsed.data,
      attachments,
      name: user?.name || user?.businessName || "Distributor Partner",
      email: user?.email || "",
      phone: user?.phone || "",
    });
    setSubmittedTicketId(res.ticketId);
    setForm({
      subject: "",
      category: "technical_issue",
      priority: "medium",
      referenceId: "",
      description: "",
    });
    setAttachments([]);
    refetchTickets();
  };

  const handleCloseModal = () => {
    setSubmittedTicketId(null);
    setCopied(false);
    onClose();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto"
      onClick={handleCloseModal}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-3xl rounded-3xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Polished Header */}
        <div className="relative px-6 py-5 sm:px-8 bg-gray-100 text-black">
          <button
            type="button"
            onClick={handleCloseModal}
            aria-label="Close support modal"
            className="absolute right-4 top-4 p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
          >
            <X size={18} />
          </button>

          <div className="flex items-center gap-3.5">
            <div className="bg-amber-250 w-11 h-11 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <Headset size={22} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg sm:text-xl font-black tracking-tight">
                  Distributor Helpdesk
                </h2>
              </div>
              <p className="text-xs text-black mt-0.5">
                Submit operational, payout, or network tickets directly to
                ILUMAA SuperAdmin Operations
              </p>
            </div>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 sm:p-7 max-h-[75vh] overflow-y-auto">
          {tab === "history" ? (
            <div className="space-y-3">
              {loadingTickets ? (
                <div className="py-12 flex flex-col items-center justify-center text-slate-500 gap-2 text-xs">
                  <Loader2 size={22} className="animate-spin text-[#004AC6]" />
                  <span>Loading your support tickets...</span>
                </div>
              ) : myTickets.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <MessageSquare
                    size={28}
                    className="mx-auto text-slate-300 dark:text-slate-600"
                  />
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                    No tickets logged yet
                  </p>
                  <p className="text-xs text-slate-500">
                    Switch to Raise New Ticket to contact SuperAdmin support.
                  </p>
                </div>
              ) : (
                myTickets.map((t) => (
                  <div
                    key={t._id || t.ticketId}
                    className="p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-black text-[#004AC6] dark:text-blue-400">
                        {t.ticketId}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                          {t.priority}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            t.status === "resolved" || t.status === "closed"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {t.status.replace(/_/g, " ")}
                        </span>
                      </div>
                    </div>
                    <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                      {t.subject}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {t.message}
                    </p>
                    {t.adminNotes && (
                      <p className="text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 rounded-xl px-3 py-2">
                        <strong>SuperAdmin Response:</strong> {t.adminNotes}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          ) : submittedTicketId ? (
            <div className="py-8 text-center space-y-5">
              <div className="mx-auto w-16 h-16 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 flex items-center justify-center border border-emerald-200">
                <CheckCircle2 size={34} />
              </div>
              <div>
                <h3 className="text-xl font-black text-slate-900 dark:text-white">
                  Support Ticket Confirmed!
                </h3>
                <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                  Your ticket has been routed live to ILUMAA SuperAdmin
                  Operations. Use this reference ID to track updates.
                </p>
              </div>

              <div className="inline-flex items-center gap-3 px-5 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="font-mono text-base font-black text-[#004AC6] dark:text-blue-400">
                  {submittedTicketId}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(submittedTicketId);
                    setCopied(true);
                    toast.success("Ticket ID copied");
                  }}
                  className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-slate-700 text-slate-500 cursor-pointer"
                >
                  {copied ? (
                    <Check size={15} className="text-emerald-600" />
                  ) : (
                    <Copy size={15} />
                  )}
                </button>
              </div>

              <div className="flex justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setTab("history")}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold cursor-pointer"
                >
                  View Ticket History
                </button>
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-5 py-2.5 rounded-xl bg-[#004AC6] text-white text-xs font-bold cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Issue Category */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                    Issue Category <span className="text-red-500">*</span>
                  </label>

                  <select
                    className="w-full h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700
      bg-white dark:bg-slate-800 text-sm text-slate-700 dark:text-slate-200
      focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
      transition-all cursor-pointer"
                  >
                    <option value="">Select category</option>
                    {CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Urgency Level */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                    Urgency Level
                  </label>

                  <select
                    className="w-full h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700
      bg-white dark:bg-slate-800 text-sm text-slate-700 dark:text-slate-200
      focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
      transition-all cursor-pointer"
                  >
                    <option value="">Select urgency</option>
                    {PRIORITIES.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Step 3: Subject & Reference ID */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Ticket Subject *
                  </label>
                  <input
                    type="text"
                    value={form.subject}
                    onChange={(e) =>
                      setForm({ ...form, subject: e.target.value })
                    }
                    placeholder={selectedCategory.placeholder}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs outline-none focus:border-[#004AC6]"
                  />
                  {errors.subject && (
                    <p className="text-[11px] font-semibold text-rose-600 mt-1">
                      {errors.subject}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Reference ID{" "}
                    <span className="font-normal text-slate-400">
                      (Optional)
                    </span>
                  </label>
                  <input
                    type="text"
                    value={form.referenceId || ""}
                    onChange={(e) =>
                      setForm({ ...form, referenceId: e.target.value })
                    }
                    placeholder="Order #, Waybill #, or Node ID"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono outline-none focus:border-[#004AC6]"
                  />
                </div>
              </div>

              {/* Step 4: Detailed Description */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Detailed Description *
                </label>
                <textarea
                  rows={4}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="Provide complete details including order numbers, SKU codes, or payout references..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs outline-none focus:border-[#004AC6]"
                />
                {errors.description && (
                  <p className="text-[11px] font-semibold text-rose-600 mt-1">
                    {errors.description}
                  </p>
                )}
              </div>

              {/* Step 5: Attachment Dropzone */}
              <div>
                <label className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 hover:border-[#004AC6] cursor-pointer transition">
                  <div className="flex items-center gap-3">
                    {uploading ? (
                      <Loader2
                        size={18}
                        className="animate-spin text-[#004AC6]"
                      />
                    ) : (
                      <UploadCloud size={18} className="text-[#004AC6]" />
                    )}
                    <div>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        {uploading
                          ? "Uploading attachment..."
                          : "Attach screenshot, invoice, or PDF"}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        Max 10MB · PNG, JPG, or PDF
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-[#004AC6]">
                    Browse File
                  </span>
                  <input
                    type="file"
                    className="hidden"
                    accept="image/*,.pdf"
                    onChange={handleFileUpload}
                    disabled={uploading}
                  />
                </label>

                {attachments.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {attachments.map((att, idx) => (
                      <span
                        key={`${att.url}-${idx}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
                      >
                        <FileText size={13} className="text-[#004AC6]" />
                        <span className="max-w-[160px] truncate">
                          {att.fileName}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setAttachments((prev) =>
                              prev.filter((_, i) => i !== idx),
                            )
                          }
                          className="text-slate-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 size={12} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Footer Actions */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <p className="text-[11px] text-slate-400">
                  Logged as{" "}
                  <strong className="text-slate-600 dark:text-slate-300">
                    {user?.email || "Distributor"}
                  </strong>
                </p>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleCloseModal}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitMutation.isPending || uploading}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#004AC6] hover:bg-blue-700 text-white text-xs font-bold shadow-sm cursor-pointer disabled:opacity-50"
                  >
                    <Send size={13} />
                    <span>
                      {submitMutation.isPending
                        ? "Submitting..."
                        : "Submit Support Ticket"}
                    </span>
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
