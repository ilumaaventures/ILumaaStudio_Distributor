import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  FileText,
  Landmark,
  Loader2,
  Lock,
  RefreshCw,
  ShieldCheck,
  Upload,
} from "lucide-react";
import toast from "react-hot-toast";
import PageHeader from "../../components/common/PageHeader";
import {
  getMyDistributorProfileService,
  submitMyDistributorKycService,
} from "../../api/authApi";
import { extractApiError } from "../../api/baseApi";
import { loadUser } from "../../redux/authActions";
import { useAppDispatch, useAppSelector } from "../../redux/store";

export default function KycVerification() {
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((state) => state.auth);

  const [fetching, setFetching] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [kycStatus, setKycStatus] = useState<string>(
    String(user?.kycStatus || "PENDING").toUpperCase(),
  );
  const [kycRemarks, setKycRemarks] = useState("");
  const [distributorCode, setDistributorCode] = useState(
    user?.distributorId || "",
  );

  const [form, setForm] = useState({
    panNumber: "",
    aadhaarLast4: "",
    gstExempt: false,
    gstin: "",
    bankHolderName: "",
    bankName: "",
    bankAccountNumber: "",
    ifscCode: "",
  });

  const [files, setFiles] = useState<{
    pan_document?: File;
    gst_document?: File;
    address_proof?: File;
    bank_proof?: File;
  }>({});

  const applyProfile = (dist: Record<string, unknown>) => {
    setKycStatus(String(dist.rawKycStatus || dist.kycStatus || "PENDING").toUpperCase());
    const checklist = (dist.kycChecklist || {}) as { kycRemarks?: string };
    setKycRemarks(checklist.kycRemarks || "");
    setDistributorCode(String(dist.distributorCode || dist.code || ""));
    const bank = (dist.bankAccount || {}) as { holderName?: string; bankName?: string; ifscCode?: string };
    const gst = String(dist.gstin || "");
    setForm({
      panNumber: String(dist.panNumber || ""),
      aadhaarLast4: String(dist.aadhaarLast4 || ""),
      gstExempt: gst === "EXEMPT",
      gstin: gst && !["EXEMPT", "PENDING"].includes(gst) ? gst : "",
      bankHolderName: bank.holderName || String(dist.name || ""),
      bankName: bank.bankName || "",
      bankAccountNumber: "",
      ifscCode: bank.ifscCode || "",
    });
  };

  const fetchProfile = async () => {
    try {
      setFetching(true);
      const res = await getMyDistributorProfileService();
      if (res?.distributor) {
        applyProfile(res.distributor);
      }
    } catch {
      // Keep initial state if offline
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    let active = true;
    getMyDistributorProfileService()
      .then((res) => {
        if (active && res?.distributor) {
          applyProfile(res.distributor);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setFetching(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const isVerified = ["VERIFIED", "APPROVED"].includes(kycStatus);
  const isUnderReview = kycStatus === "UNDER_REVIEW";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(form.panNumber.trim().toUpperCase())) {
      toast.error("Please enter a valid 10-character PAN (e.g. ABCDE1234F)");
      return;
    }
    if (!form.gstExempt && form.gstin.trim() && form.gstin.trim().length < 15) {
      toast.error("Enter valid 15-character GSTIN or mark GST Exempt");
      return;
    }
    if (!form.bankHolderName.trim() || !form.ifscCode.trim()) {
      toast.error("Bank account holder name and IFSC code are required");
      return;
    }

    try {
      setSubmitting(true);
      const fd = new FormData();
      fd.append("panNumber", form.panNumber.trim().toUpperCase());
      fd.append("aadhaarLast4", form.aadhaarLast4.replace(/\D/g, "").slice(-4));
      fd.append("gstExempt", String(form.gstExempt));
      if (!form.gstExempt && form.gstin.trim()) {
        fd.append("gstin", form.gstin.trim().toUpperCase());
      }
      fd.append("bankHolderName", form.bankHolderName.trim());
      fd.append("bankName", form.bankName.trim());
      if (form.bankAccountNumber.trim()) {
        fd.append("bankAccountNumber", form.bankAccountNumber.trim());
      }
      fd.append("ifscCode", form.ifscCode.trim().toUpperCase());

      if (files.pan_document) fd.append("pan_document", files.pan_document);
      if (files.gst_document) fd.append("gst_document", files.gst_document);
      if (files.address_proof) fd.append("address_proof", files.address_proof);
      if (files.bank_proof) fd.append("bank_proof", files.bank_proof);

      await submitMyDistributorKycService(fd);
      toast.success("KYC dossier submitted to SuperAdmin for verification!");
      await Promise.all([fetchProfile(), dispatch(loadUser())]);
    } catch (err) {
      toast.error(extractApiError(err, "Failed to submit KYC dossier"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        icon={ShieldCheck}
        title="Distributor KYC & Bank Verification"
        subtitle="Submit PAN, Aadhaar, GST, and settlement bank documents for SuperAdmin verification"
        onRefresh={fetchProfile}
        isRefreshing={fetching}
      />

      {/* Status Banner */}
      <div
        className={`rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          isVerified
            ? "bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800"
            : kycStatus === "REJECTED"
              ? "bg-rose-50/80 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800"
              : "bg-amber-50/80 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800"
        }`}
      >
        <div className="flex items-start gap-3">
          {isVerified ? (
            <CheckCircle2 size={22} className="text-emerald-600 shrink-0 mt-0.5" />
          ) : kycStatus === "REJECTED" ? (
            <AlertTriangle size={22} className="text-rose-600 shrink-0 mt-0.5" />
          ) : (
            <RefreshCw size={20} className="text-amber-600 shrink-0 mt-0.5" />
          )}
          <div>
            <p className="text-sm font-black text-slate-900 dark:text-white">
              KYC Status: {kycStatus.replace(/_/g, " ")}{" "}
              {distributorCode && (
                <span className="font-mono text-xs text-[#004AC6] ml-2">
                  ({distributorCode})
                </span>
              )}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
              {isVerified
                ? "Your KYC and settlement bank details are verified and locked."
                : isUnderReview
                  ? "Your KYC documents are currently under review by ILUMAA SuperAdmin."
                  : kycRemarks ||
                    "Complete your tax and bank details below to activate distributor payouts and full hub privileges."}
            </p>
          </div>
        </div>

        {isVerified && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold shrink-0">
            <Lock size={13} /> Verified &amp; Locked
          </span>
        )}
      </div>

      {fetching ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-12 flex flex-col items-center gap-2 text-xs text-slate-500">
          <Loader2 size={24} className="animate-spin text-[#004AC6]" />
          <span>Loading your KYC profile...</span>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-2xs space-y-6 text-xs"
        >
          {/* Section 1: Tax & Identity */}
          <div className="space-y-4">
            <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
              <CreditCard size={16} className="text-[#004AC6]" />
              <span>1. Tax &amp; Identity Details</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  PAN Number *
                </label>
                <input
                  type="text"
                  maxLength={10}
                  disabled={isVerified}
                  required
                  value={form.panNumber}
                  onChange={(e) =>
                    setForm({ ...form, panNumber: e.target.value.toUpperCase() })
                  }
                  placeholder="ABCDE1234F"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold uppercase disabled:opacity-60"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Aadhaar Last 4 Digits
                </label>
                <input
                  type="text"
                  maxLength={4}
                  disabled={isVerified}
                  value={form.aadhaarLast4}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      aadhaarLast4: e.target.value.replace(/\D/g, "").slice(0, 4),
                    })
                  }
                  placeholder="4821"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold disabled:opacity-60"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="inline-flex items-center gap-2 font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={isVerified}
                  checked={form.gstExempt}
                  onChange={(e) =>
                    setForm({ ...form, gstExempt: e.target.checked })
                  }
                  className="accent-[#004AC6]"
                />
                <span>GST Turnover Exempt (Under ₹40L threshold / Individual)</span>
              </label>

              {!form.gstExempt && (
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    GSTIN (15 characters)
                  </label>
                  <input
                    type="text"
                    maxLength={15}
                    disabled={isVerified}
                    value={form.gstin}
                    onChange={(e) =>
                      setForm({ ...form, gstin: e.target.value.toUpperCase() })
                    }
                    placeholder="07AAACI1122D1Z8"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold uppercase disabled:opacity-60"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Section 2: Bank Account */}
          <div className="space-y-4 pt-5 border-t border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Landmark size={16} className="text-emerald-600" />
              <span>2. Settlement Bank Account</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Account Holder Name *
                </label>
                <input
                  type="text"
                  required
                  disabled={isVerified}
                  value={form.bankHolderName}
                  onChange={(e) =>
                    setForm({ ...form, bankHolderName: e.target.value })
                  }
                  placeholder="Account holder legal name"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 disabled:opacity-60"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Bank Name
                </label>
                <input
                  type="text"
                  disabled={isVerified}
                  value={form.bankName}
                  onChange={(e) => setForm({ ...form, bankName: e.target.value })}
                  placeholder="e.g. HDFC Bank / SBI"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 disabled:opacity-60"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Bank Account Number
                </label>
                <input
                  type="text"
                  disabled={isVerified}
                  value={form.bankAccountNumber}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      bankAccountNumber: e.target.value.replace(/\D/g, ""),
                    })
                  }
                  placeholder="Enter account number to update"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono disabled:opacity-60"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  IFSC Code *
                </label>
                <input
                  type="text"
                  required
                  maxLength={11}
                  disabled={isVerified}
                  value={form.ifscCode}
                  onChange={(e) =>
                    setForm({ ...form, ifscCode: e.target.value.toUpperCase() })
                  }
                  placeholder="HDFC0000123"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold uppercase disabled:opacity-60"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Supporting Documents */}
          {!isVerified && (
            <div className="space-y-4 pt-5 border-t border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <FileText size={16} className="text-indigo-600" />
                <span>3. Upload Verification Documents (Optional / PDF or Image)</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(
                  [
                    { key: "pan_document", label: "PAN Card Copy" },
                    { key: "gst_document", label: "GST Certificate" },
                    { key: "address_proof", label: "Address / Hub Proof" },
                    { key: "bank_proof", label: "Cancelled Cheque / Passbook" },
                  ] as const
                ).map((doc) => (
                  <label
                    key={doc.key}
                    className="flex items-center justify-between gap-2 p-3.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 cursor-pointer hover:border-[#004AC6]"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-slate-800 dark:text-slate-200">
                        {doc.label}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {files[doc.key]?.name || "Click to attach file"}
                      </p>
                    </div>
                    <Upload size={15} className="text-[#004AC6] shrink-0" />
                    <input
                      type="file"
                      className="hidden"
                      accept="image/*,.pdf"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) setFiles((prev) => ({ ...prev, [doc.key]: f }));
                      }}
                    />
                  </label>
                ))}
              </div>
            </div>
          )}

          {!isVerified && (
            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#004AC6] hover:bg-blue-700 text-white text-xs font-extrabold shadow-xs cursor-pointer disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    <span>Submitting KYC Dossier...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck size={15} />
                    <span>Submit KYC for SuperAdmin Verification</span>
                  </>
                )}
              </button>
            </div>
          )}
        </form>
      )}
    </div>
  );
}
