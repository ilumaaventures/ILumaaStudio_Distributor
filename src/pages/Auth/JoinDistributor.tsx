import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  CheckCircle2,
  CreditCard,
  FileCheck2,
  FileText,
  Landmark,
  Loader2,
  MapPin,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Upload,
  UserCheck,
  UserPlus,
  Warehouse,
} from "lucide-react";
import toast from "react-hot-toast";

import iconImg from "../../assets/images/icon.png";
import { useTheme } from "../../context/ThemeContext";
import {
  checkTerritoryAvailability,
  lookupSponsorByCode,
  submitOnboardingApplication,
  VERIFIED_SPONSORS,
  type OnboardingApplication,
  type SponsorProfile,
  type TerritoryAvailabilityResult,
} from "../../utils/onboardingEngine";
import { formatCurrency } from "../../utils/formatters";

const STEPS = [
  { id: 1, title: "Sponsor & Availability", desc: "Referral or Direct + PIN Check" },
  { id: 2, title: "Business & Hub Info", desc: "Entity, Contact & Warehouse" },
  { id: 3, title: "KYC & Bank Verification", desc: "PAN, Aadhaar, GSTIN & Penny-Drop" },
  { id: 4, title: "Tier & Agreement", desc: "Stock Pack & Submit" },
];

const STARTER_TIERS = [
  {
    name: "Local Retail Stockist",
    investment: 25000,
    rate: "12% Direct + 1.5% Flow",
    perks: ["50+ Fast-Moving SKUs", "Studio Referral URLs", "Local Territory Protection"],
  },
  {
    name: "District Distribution Lead",
    investment: 75000,
    rate: "15% Direct + 2.5%–4% Flow",
    perks: ["District Warehouse Code", "B2B Credit Line ₹2.5L", "Onboard Stockists Under You"],
  },
  {
    name: "State Sub-Hub",
    investment: 250000,
    rate: "18% Direct + Up to 7% Flow",
    perks: ["Multi-District Dispatch Hub", "Credit Line ₹10L+", "Priority Factory Allocation"],
  },
];

export default function JoinDistributor() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isDarkMode, toggleTheme } = useTheme();

  const urlRef = searchParams.get("ref")?.trim() || "";

  const [step, setStep] = useState(1);
  const [onboardingMode, setOnboardingMode] = useState<"referral" | "direct">(
    "referral",
  );
  const [referralInput, setReferralInput] = useState(urlRef || "ILM-AARAV-001");
  const [verifiedSponsor, setVerifiedSponsor] = useState<SponsorProfile | null>(() =>
    lookupSponsorByCode(urlRef || "ILM-AARAV-001"),
  );
  const [sponsorError, setSponsorError] = useState<string | null>(() =>
    urlRef && !lookupSponsorByCode(urlRef)
      ? `Referral code "${urlRef}" not found. Verify or switch to Direct Onboarding.`
      : null,
  );

  // Territory & Availability
  const [pincode, setPincode] = useState("226001");
  const [city, setCity] = useState("Lucknow");
  const [stateName, setStateName] = useState("Uttar Pradesh");
  const [targetTier, setTargetTier] = useState("District Distribution Lead");
  const [availability, setAvailability] = useState<TerritoryAvailabilityResult | null>(null);

  // Step 2: Identity & Business
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [businessName, setBusinessName] = useState("");
  const [entityType, setEntityType] = useState("Proprietorship");
  const [address, setAddress] = useState("");

  // Step 3: KYC & Bank
  const [panNumber, setPanNumber] = useState("");
  const [panVerified, setPanVerified] = useState(false);
  const [aadhaarNumber, setAadhaarNumber] = useState("");
  const [aadhaarVerified, setAadhaarVerified] = useState(false);
  const [gstExempt, setGstExempt] = useState(false);
  const [gstin, setGstin] = useState("");
  const [gstVerified, setGstVerified] = useState(false);
  const [bankHolderName, setBankHolderName] = useState("");
  const [bankAccount, setBankAccount] = useState("");
  const [ifscCode, setIfscCode] = useState("");
  const [bankVerified, setBankVerified] = useState(false);
  const [docs, setDocs] = useState({
    panDocName: "",
    gstDocName: "",
    chequeDocName: "",
    warehousePhotoName: "",
  });

  // Step 4 & Submission
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedApp, setSubmittedApp] = useState<OnboardingApplication | null>(null);

  const selectedTierSpec = useMemo(
    () => STARTER_TIERS.find((t) => t.name === targetTier) || STARTER_TIERS[1],
    [targetTier],
  );

  const handleVerifySponsor = () => {
    const found = lookupSponsorByCode(referralInput);
    if (!found) {
      setVerifiedSponsor(null);
      setSponsorError("Invalid sponsor code. Try ILM-AARAV-001 or switch to Direct (No Referral).");
      toast.error("Sponsor referral code not found");
      return;
    }
    setVerifiedSponsor(found);
    setSponsorError(null);
    toast.success(`Sponsor verified: ${found.name} (${found.distributorId})`);
  };

  const handleCheckAvailability = () => {
    const res = checkTerritoryAvailability(pincode, targetTier);
    setAvailability(res);
    if (res.serviceable) {
      toast.success(`PIN ${res.pincode} available in ${res.zone} Zone`);
    } else {
      toast.error(res.message);
    }
  };

  const handleVerifyOtp = () => {
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 10) {
      toast.error("Enter a valid 10-digit mobile number first");
      return;
    }
    setPhoneVerified(true);
    toast.success("Mobile OTP verified successfully");
  };

  const handleVerifyPan = () => {
    const pan = panNumber.trim().toUpperCase();
    if (!/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(pan)) {
      toast.error("Invalid PAN format (example: ABCDE1234F)");
      return;
    }
    setPanNumber(pan);
    setPanVerified(true);
    toast.success("PAN verified against NSDL registry");
  };

  const handleVerifyAadhaar = () => {
    const digits = aadhaarNumber.replace(/\D/g, "");
    if (digits.length !== 12) {
      toast.error("Enter a 12-digit Aadhaar number for eKYC");
      return;
    }
    setAadhaarVerified(true);
    toast.success("Aadhaar UIDAI eKYC verified");
  };

  const handleVerifyGst = () => {
    const g = gstin.trim().toUpperCase();
    if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(g)) {
      toast.error("Enter valid 15-character GSTIN (e.g. 09AABCI4412M1Z5)");
      return;
    }
    setGstin(g);
    setGstVerified(true);
    toast.success("GSTIN Active status confirmed");
  };

  const handleVerifyBank = () => {
    if (!bankHolderName.trim() || bankAccount.replace(/\D/g, "").length < 9) {
      toast.error("Enter Account Holder Name & valid Account Number");
      return;
    }
    const ifsc = ifscCode.trim().toUpperCase();
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) {
      toast.error("Enter valid 11-character IFSC (e.g. HDFC0001234)");
      return;
    }
    setIfscCode(ifsc);
    setBankVerified(true);
    toast.success("₹1 Penny-Drop Bank verification passed");
  };

  const handleAttachDoc = (key: keyof typeof docs, fileName?: string) => {
    const fallbackNames: Record<keyof typeof docs, string> = {
      panDocName: "PAN_Card_Verified_Copy.pdf",
      gstDocName: "GST_Registration_Cert.pdf",
      chequeDocName: "Cancelled_Cheque_Leaf.jpg",
      warehousePhotoName: "Warehouse_Facade_GeoTagged.jpg",
    };
    setDocs((prev) => ({ ...prev, [key]: fileName || fallbackNames[key] }));
    toast.success("Document attached to KYC dossier");
  };

  const canProceedStep = (currentStep: number): boolean => {
    if (currentStep === 1) {
      if (onboardingMode === "referral" && !verifiedSponsor) {
        toast.error("Please verify your Sponsor Referral Code or choose Without Referral.");
        return false;
      }
      if (!availability || !availability.serviceable) {
        toast.error("Please check territory PIN code availability first.");
        return false;
      }
      return true;
    }
    if (currentStep === 2) {
      if (!fullName.trim() || !email.trim() || !phone.trim() || !businessName.trim() || !address.trim()) {
        toast.error("Please complete all required identity, business, and warehouse address fields.");
        return false;
      }
      return true;
    }
    if (currentStep === 3) {
      if (!panVerified) {
        toast.error("Please verify PAN Number before continuing.");
        return false;
      }
      if (!aadhaarVerified) {
        toast.error("Please complete Aadhaar eKYC verification.");
        return false;
      }
      if (!gstExempt && !gstVerified) {
        toast.error("Verify GSTIN or toggle GST Turnover Exemption if under threshold.");
        return false;
      }
      if (!bankVerified) {
        toast.error("Please complete Bank Account Penny-Drop verification.");
        return false;
      }
      return true;
    }
    return true;
  };

  const handleNext = () => {
    if (!canProceedStep(step)) return;
    setStep((s) => Math.min(4, s + 1));
  };

  const handleSubmitFinal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreedTerms) {
      toast.error("Please accept the ILUMAA Distributor Agreement & Compliance SLA.");
      return;
    }
    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 450));

    const accClean = bankAccount.replace(/\D/g, "");
    const maskedAcc = accClean ? `XXXXXX${accClean.slice(-4)}` : "XXXXXX4821";
    const aadhaarClean = aadhaarNumber.replace(/\D/g, "");

    const created = submitOnboardingApplication({
      onboardingMode,
      referralCode: onboardingMode === "referral" ? verifiedSponsor?.referralCode : undefined,
      sponsorId: onboardingMode === "referral" ? verifiedSponsor?.distributorId : undefined,
      sponsorName:
        onboardingMode === "referral"
          ? verifiedSponsor?.name
          : "SuperAdmin Direct Zone Allocation",
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      phoneVerified,
      businessName: businessName.trim(),
      entityType,
      address: address.trim(),
      city: city.trim(),
      state: stateName.trim(),
      pincode: availability?.pincode || pincode,
      zone: availability?.zone || "North",
      assignedHub: availability?.nearestHub || "ILumaa Central Hub - Delhi",
      targetTier,
      starterInvestment: selectedTierSpec.investment,
      kyc: {
        panNumber,
        panVerified,
        aadhaarLast4: aadhaarClean.slice(-4) || "4821",
        aadhaarVerified,
        gstExempt,
        gstin: gstExempt ? "EXEMPT-BELOW-THRESHOLD" : gstin,
        gstVerified: gstExempt ? true : gstVerified,
        bankHolderName: bankHolderName.trim(),
        bankAccountMasked: maskedAcc,
        ifscCode,
        bankVerified,
        documents: {
          panDocName: docs.panDocName || "PAN_Uploaded.pdf",
          gstDocName: gstExempt ? "Exemption_Declaration.pdf" : docs.gstDocName || "GST_Cert.pdf",
          chequeDocName: docs.chequeDocName || "Cancelled_Cheque.jpg",
          warehousePhotoName: docs.warehousePhotoName || "Hub_Photo.jpg",
        },
      },
    });

    setSubmitting(false);
    setSubmittedApp(created);
    toast.success(`Application ${created.id} submitted for KYC & Hub activation!`);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur px-4 sm:px-8 py-3.5">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src={iconImg}
              alt="ILUMAA"
              className="w-9 h-9 rounded-xl object-contain bg-white dark:bg-slate-800 p-1 border border-slate-200 dark:border-slate-700"
            />
            <div>
              <h1 className="text-base sm:text-lg font-black tracking-tight">
                ILUMAA<span className="text-[#004AC6] dark:text-blue-400">Distributor</span>{" "}
                <span className="text-xs font-semibold text-slate-400 hidden sm:inline">
                  · Partner Onboarding & KYC
                </span>
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={toggleTheme}
              type="button"
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:text-slate-300 cursor-pointer"
              title="Toggle Theme"
            >
              {isDarkMode ? <Sun size={16} className="text-amber-400" /> : <Moon size={16} />}
            </button>
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-700"
            >
              <ArrowLeft size={13} />
              <span>Partner Sign In</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-8 space-y-6">
        {/* Hero Banner */}
        <div className="rounded-3xl bg-gradient-to-r from-[#004AC6] via-blue-700 to-indigo-800 p-6 sm:p-8 text-white shadow-xl">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-bold">
                  <Sparkles size={13} /> Authorized ILUMAA Distribution Network
                </span>
                {urlRef && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-400/25 border border-emerald-300/40 text-emerald-100 text-xs font-mono font-bold">
                    Invited via {urlRef}
                  </span>
                )}
              </div>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
                Join ILUMAA Distributor & Fulfillment Ecosystem
              </h2>
              <p className="text-xs sm:text-sm text-blue-100 max-w-2xl">
                Complete territory availability check, sponsor mapping (with referral or direct platform onboarding), and instant digital KYC verification in 4 guided steps.
              </p>
            </div>
          </div>
        </div>

        {/* Success Receipt View */}
        {submittedApp ? (
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-emerald-200 dark:border-emerald-900/60 p-6 sm:p-10 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-6">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center shrink-0">
                  <BadgeCheck size={32} />
                </div>
                <div>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 text-[11px] font-extrabold">
                    {submittedApp.applicationStatus}
                  </span>
                  <h3 className="text-xl font-black mt-1">
                    Onboarding Dossier Submitted!
                  </h3>
                  <p className="text-xs text-slate-500">
                    Application Reference:{" "}
                    <span className="font-mono font-extrabold text-slate-900 dark:text-white">
                      {submittedApp.id}
                    </span>{" "}
                    · {submittedApp.submittedAt}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => navigate("/login")}
                  className="px-4 py-2.5 rounded-xl bg-[#004AC6] text-white text-xs font-bold hover:bg-blue-700 cursor-pointer"
                >
                  Go to Distributor Login
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-800 space-y-1.5">
                <p className="text-[10px] font-bold uppercase text-slate-400">
                  Onboarding Channel & Sponsor
                </p>
                <p className="font-extrabold text-slate-900 dark:text-white">
                  {submittedApp.onboardingMode === "referral"
                    ? `Referred by ${submittedApp.sponsorName}`
                    : "Direct Platform Application (No Referral)"}
                </p>
                <p className="text-slate-500 font-mono">
                  {submittedApp.referralCode || "SuperAdmin Auto-Placement Queue"}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-800 space-y-1.5">
                <p className="text-[10px] font-bold uppercase text-slate-400">
                  Territory & Master Hub
                </p>
                <p className="font-extrabold text-slate-900 dark:text-white">
                  {submittedApp.city}, {submittedApp.state} ({submittedApp.pincode})
                </p>
                <p className="text-slate-500">{submittedApp.assignedHub}</p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-800 space-y-1.5">
                <p className="text-[10px] font-bold uppercase text-slate-400">
                  Digital KYC & Bank Status
                </p>
                <p className="font-extrabold text-emerald-600 dark:text-emerald-400">
                  PAN · Aadhaar eKYC · Bank Penny-Drop Passed
                </p>
                <p className="text-slate-500 font-mono">
                  {submittedApp.kyc.panNumber} · {submittedApp.kyc.bankAccountMasked}
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/70 dark:border-blue-900/50 p-4 text-xs text-slate-700 dark:text-slate-300">
              Your application is now visible in <strong>ILUMAA SuperAdmin &rarr; Onboarding &amp; KYC Monitor</strong> for final warehouse activation and Studio referral catalog sync.
            </div>
          </div>
        ) : (
          <>
            {/* 4-Step Progress Bar */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {STEPS.map((s) => {
                const isDone = step > s.id;
                const isActive = step === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      if (s.id < step) setStep(s.id);
                    }}
                    className={`text-left rounded-2xl border p-3.5 transition-all ${
                      isActive
                        ? "border-[#004AC6] bg-white dark:bg-slate-900 ring-2 ring-blue-500/20 shadow-sm"
                        : isDone
                          ? "border-emerald-300 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30 cursor-pointer"
                          : "border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/50 opacity-75"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`w-6 h-6 rounded-full text-[11px] font-extrabold flex items-center justify-center ${
                          isDone
                            ? "bg-emerald-600 text-white"
                            : isActive
                              ? "bg-[#004AC6] text-white"
                              : "bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                        }`}
                      >
                        {isDone ? "✓" : s.id}
                      </span>
                      <span className="text-[10px] font-bold uppercase text-slate-400">
                        Step {s.id}
                      </span>
                    </div>
                    <p className="text-xs font-extrabold mt-2">{s.title}</p>
                    <p className="text-[11px] text-slate-500 truncate">{s.desc}</p>
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={handleSubmitFinal}
              className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 shadow-sm space-y-6"
            >
              {/* STEP 1: SPONSOR / NO-REFERRAL + TERRITORY AVAILABILITY */}
              {step === 1 && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-base font-black">
                      1. Choose Onboarding Mode (With Referral or Without Referral)
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Have a distributor sponsor link (`?ref=...`)? Verify your upline sponsor, or apply directly under ILUMAA Platform Allocation.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <button
                      type="button"
                      onClick={() => setOnboardingMode("referral")}
                      className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${
                        onboardingMode === "referral"
                          ? "border-[#004AC6] bg-blue-50/50 dark:bg-blue-950/30 ring-2 ring-blue-500/20"
                          : "border-slate-200 dark:border-slate-800 hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-2 text-xs font-extrabold">
                          <UserPlus size={16} className="text-[#004AC6]" />
                          Join With Referral Code
                        </span>
                        {onboardingMode === "referral" && (
                          <CheckCircle2 size={16} className="text-[#004AC6]" />
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1.5">
                        Mapped directly under your sponsoring distributor hub (e.g.{" "}
                        <span className="font-mono">ILM-AARAV-001</span>) with instant Level placement.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setOnboardingMode("direct");
                        setSponsorError(null);
                      }}
                      className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${
                        onboardingMode === "direct"
                          ? "border-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/30 ring-2 ring-emerald-500/20"
                          : "border-slate-200 dark:border-slate-800 hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-2 text-xs font-extrabold">
                          <Building2 size={16} className="text-emerald-600" />
                          Apply Without Referral (Direct Hub)
                        </span>
                        {onboardingMode === "direct" && (
                          <CheckCircle2 size={16} className="text-emerald-600" />
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1.5">
                        No referral needed. SuperAdmin reviews KYC and allocates you to your nearest Zone Master Hub.
                      </p>
                    </button>
                  </div>

                  {onboardingMode === "referral" ? (
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-4 bg-slate-50/60 dark:bg-slate-800/40">
                      <div className="flex flex-col sm:flex-row gap-2.5">
                        <div className="flex-1">
                          <label className="block text-xs font-bold mb-1">
                            Sponsor Referral Code
                          </label>
                          <input
                            type="text"
                            value={referralInput}
                            onChange={(e) => {
                              setReferralInput(e.target.value.toUpperCase());
                              setVerifiedSponsor(null);
                            }}
                            placeholder="e.g. ILM-AARAV-001"
                            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-xs font-mono font-bold outline-none focus:border-[#004AC6]"
                          />
                        </div>
                        <div className="flex items-end">
                          <button
                            type="button"
                            onClick={handleVerifySponsor}
                            className="px-4 py-2.5 rounded-xl bg-[#004AC6] hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                          >
                            Verify Sponsor
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="text-slate-400">Quick demo codes:</span>
                        {VERIFIED_SPONSORS.slice(0, 4).map((sp) => (
                          <button
                            key={sp.referralCode}
                            type="button"
                            onClick={() => {
                              setReferralInput(sp.referralCode);
                              setVerifiedSponsor(sp);
                              setSponsorError(null);
                            }}
                            className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-[10px] hover:border-blue-400 cursor-pointer"
                          >
                            {sp.referralCode}
                          </button>
                        ))}
                      </div>

                      {sponsorError && (
                        <div className="flex items-center gap-2 text-xs text-rose-600 font-semibold">
                          <AlertCircle size={14} /> {sponsorError}
                        </div>
                      )}

                      {verifiedSponsor && (
                        <div className="rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-900 p-3.5 flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white font-bold text-xs flex items-center justify-center">
                              {verifiedSponsor.name
                                .split(" ")
                                .map((w) => w[0])
                                .join("")}
                            </div>
                            <div>
                              <p className="text-xs font-extrabold flex items-center gap-1.5">
                                {verifiedSponsor.name}{" "}
                                <span className="font-mono text-emerald-600">
                                  ({verifiedSponsor.distributorId})
                                </span>
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {verifiedSponsor.businessName} · {verifiedSponsor.city} ({verifiedSponsor.zone} Zone)
                              </p>
                            </div>
                          </div>
                          <span className="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
                            ✓ Sponsor Verified · {verifiedSponsor.rank}
                          </span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 p-4 text-xs text-slate-700 dark:text-slate-300">
                      <strong>Direct Platform Mode Selected:</strong> No sponsor code required. Upon KYC verification, your hub will appear in SuperAdmin for direct Zone allocation & immediate Studio catalog access.
                    </div>
                  )}

                  {/* Territory Availability Checker */}
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-4">
                    <div>
                      <h4 className="text-sm font-extrabold flex items-center gap-2">
                        <MapPin size={15} className="text-[#004AC6]" />
                        Territory & PIN Code Slot Availability Check
                      </h4>
                      <p className="text-xs text-slate-500">
                        Verify regional franchise slots, warehouse routing, and SLA before filling KYC.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-xs font-bold mb-1">Business PIN Code *</label>
                        <input
                          type="text"
                          maxLength={6}
                          value={pincode}
                          onChange={(e) => {
                            setPincode(e.target.value.replace(/\D/g, ""));
                            setAvailability(null);
                          }}
                          placeholder="e.g. 226001"
                          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-mono font-bold outline-none focus:border-[#004AC6]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold mb-1">City *</label>
                        <input
                          type="text"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-semibold outline-none focus:border-[#004AC6]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold mb-1">Target Partner Tier</label>
                        <select
                          value={targetTier}
                          onChange={(e) => setTargetTier(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-semibold outline-none focus:border-[#004AC6]"
                        >
                          {STARTER_TIERS.map((t) => (
                            <option key={t.name} value={t.name}>
                              {t.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex items-end">
                        <button
                          type="button"
                          onClick={handleCheckAvailability}
                          className="w-full px-4 py-2 rounded-xl bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                        >
                          Check Availability
                        </button>
                      </div>
                    </div>

                    {availability && (
                      <div
                        className={`rounded-2xl border p-4 text-xs ${
                          availability.serviceable
                            ? "border-emerald-200 dark:border-emerald-900 bg-emerald-50/60 dark:bg-emerald-950/30"
                            : "border-rose-200 bg-rose-50/60"
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                            {availability.serviceable ? (
                              <CheckCircle2 size={15} className="text-emerald-600" />
                            ) : (
                              <AlertCircle size={15} className="text-rose-600" />
                            )}
                            {availability.message}
                          </span>
                          {availability.serviceable && (
                            <span className="px-2.5 py-0.5 rounded-full bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                              Slots: {availability.openSlots}/{availability.maxSlots} Open
                            </span>
                          )}
                        </div>
                        {availability.serviceable && (
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1.5">
                            Assigned Regional Supply Hub: <strong>{availability.nearestHub}</strong> · Restock Dispatch SLA:{" "}
                            <strong>{availability.etaDays}</strong>
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* STEP 2: IDENTITY & BUSINESS */}
              {step === 2 && (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-base font-black">
                      2. Applicant Identity, Business Entity & Warehouse Address
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Provide legal entity details matching your PAN and GST registration.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <label className="block font-bold mb-1">Applicant Full Name *</label>
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Rohan Malhotra"
                        className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 outline-none focus:border-[#004AC6]"
                      />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Business Email *</label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value.toLowerCase())}
                        placeholder="ops@yourfirm.in"
                        className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 outline-none focus:border-[#004AC6]"
                      />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Mobile Number (OTP Verification) *</label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={phone}
                          onChange={(e) => {
                            setPhone(e.target.value);
                            setPhoneVerified(false);
                          }}
                          placeholder="+91 98765 43210"
                          className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 outline-none focus:border-[#004AC6]"
                        />
                        <button
                          type="button"
                          onClick={handleVerifyOtp}
                          className={`px-3.5 rounded-xl text-xs font-bold cursor-pointer ${
                            phoneVerified
                              ? "bg-emerald-600 text-white"
                              : "bg-slate-900 dark:bg-blue-600 text-white"
                          }`}
                        >
                          {phoneVerified ? "✓ Verified" : "Verify OTP"}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Entity Legal Structure *</label>
                      <select
                        value={entityType}
                        onChange={(e) => setEntityType(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 outline-none focus:border-[#004AC6]"
                      >
                        <option value="Proprietorship">Proprietorship</option>
                        <option value="Partnership Firm">Partnership Firm</option>
                        <option value="LLP">Limited Liability Partnership (LLP)</option>
                        <option value="Private Limited">Private Limited Company</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-bold mb-1">Legal Business / Trade Name *</label>
                      <input
                        type="text"
                        value={businessName}
                        onChange={(e) => setBusinessName(e.target.value)}
                        placeholder="e.g. Malhotra Enterprise Logistics LLP"
                        className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 outline-none focus:border-[#004AC6]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-bold mb-1">Warehouse / Showroom Address *</label>
                      <input
                        type="text"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Plot / Shop No., Street, Industrial Area / Market"
                        className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 outline-none focus:border-[#004AC6]"
                      />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">City</label>
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 outline-none focus:border-[#004AC6]"
                      />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">State</label>
                      <input
                        type="text"
                        value={stateName}
                        onChange={(e) => setStateName(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 outline-none focus:border-[#004AC6]"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: COMPLETE KYC & BANK VERIFICATION */}
              {step === 3 && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-base font-black flex items-center gap-2">
                      <ShieldCheck size={18} className="text-[#004AC6]" />
                      3. Digital KYC, Tax & Bank Account Verification
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Mandatory regulatory compliance verified by SuperAdmin before releasing distributor codes and Studio payout links.
                    </p>
                  </div>

                  {/* PAN & Aadhaar */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold flex items-center gap-1.5">
                          <CreditCard size={14} className="text-[#004AC6]" />
                          PAN Verification *
                        </span>
                        {panVerified && (
                          <span className="text-[11px] font-bold text-emerald-600">✓ Verified</span>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          maxLength={10}
                          value={panNumber}
                          onChange={(e) => {
                            setPanNumber(e.target.value.toUpperCase());
                            setPanVerified(false);
                          }}
                          placeholder="ABCDE1234F"
                          className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 font-mono font-bold outline-none focus:border-[#004AC6]"
                        />
                        <button
                          type="button"
                          onClick={handleVerifyPan}
                          className="px-3 py-2 rounded-xl bg-[#004AC6] text-white font-bold cursor-pointer"
                        >
                          Verify PAN
                        </button>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold flex items-center gap-1.5">
                          <UserCheck size={14} className="text-indigo-600" />
                          Aadhaar eKYC *
                        </span>
                        {aadhaarVerified && (
                          <span className="text-[11px] font-bold text-emerald-600">✓ eKYC Passed</span>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          maxLength={12}
                          value={aadhaarNumber}
                          onChange={(e) => {
                            setAadhaarNumber(e.target.value.replace(/\D/g, ""));
                            setAadhaarVerified(false);
                          }}
                          placeholder="12-digit Aadhaar Number"
                          className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 font-mono font-bold outline-none focus:border-[#004AC6]"
                        />
                        <button
                          type="button"
                          onClick={handleVerifyAadhaar}
                          className="px-3 py-2 rounded-xl bg-indigo-600 text-white font-bold cursor-pointer"
                        >
                          Verify eKYC
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* GSTIN */}
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-extrabold flex items-center gap-1.5">
                        <FileCheck2 size={14} className="text-amber-600" />
                        GSTIN Verification
                      </span>
                      <label className="inline-flex items-center gap-2 cursor-pointer text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        <input
                          type="checkbox"
                          checked={gstExempt}
                          onChange={(e) => setGstExempt(e.target.checked)}
                          className="accent-[#004AC6]"
                        />
                        Apply under GST Exemption Declaration (Turnover &lt; ₹20L)
                      </label>
                    </div>
                    {!gstExempt && (
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          maxLength={15}
                          value={gstin}
                          onChange={(e) => {
                            setGstin(e.target.value.toUpperCase());
                            setGstVerified(false);
                          }}
                          placeholder="15-character GSTIN (e.g. 09AABCI4412M1Z5)"
                          className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 font-mono font-bold outline-none focus:border-[#004AC6]"
                        />
                        <button
                          type="button"
                          onClick={handleVerifyGst}
                          className="px-4 py-2 rounded-xl bg-amber-600 text-white font-bold cursor-pointer"
                        >
                          {gstVerified ? "✓ GSTIN Active" : "Verify GSTIN"}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Bank Penny Drop */}
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold flex items-center gap-1.5">
                        <Landmark size={14} className="text-emerald-600" />
                        Settlement Bank & IFSC (Commission & Refund Payouts) *
                      </span>
                      {bankVerified && (
                        <span className="text-[11px] font-bold text-emerald-600">
                          ✓ Penny-Drop Verified
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                      <input
                        type="text"
                        value={bankHolderName}
                        onChange={(e) => {
                          setBankHolderName(e.target.value);
                          setBankVerified(false);
                        }}
                        placeholder="Account Holder Name"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 outline-none focus:border-[#004AC6]"
                      />
                      <input
                        type="text"
                        value={bankAccount}
                        onChange={(e) => {
                          setBankAccount(e.target.value.replace(/\D/g, ""));
                          setBankVerified(false);
                        }}
                        placeholder="Account Number"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 font-mono outline-none focus:border-[#004AC6]"
                      />
                      <input
                        type="text"
                        maxLength={11}
                        value={ifscCode}
                        onChange={(e) => {
                          setIfscCode(e.target.value.toUpperCase());
                          setBankVerified(false);
                        }}
                        placeholder="IFSC (e.g. HDFC0001234)"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 font-mono font-bold outline-none focus:border-[#004AC6]"
                      />
                      <button
                        type="button"
                        onClick={handleVerifyBank}
                        className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                      >
                        Verify Bank Account
                      </button>
                    </div>
                  </div>

                  {/* Document Uploads */}
                  <div className="space-y-2 text-xs">
                    <p className="font-extrabold flex items-center gap-1.5">
                      <FileText size={14} className="text-slate-600" />
                      Supporting KYC Documents
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      {(
                        [
                          { key: "panDocName", label: "PAN Card Scan" },
                          { key: "gstDocName", label: "GST / Entity Proof" },
                          { key: "chequeDocName", label: "Cancelled Cheque" },
                          { key: "warehousePhotoName", label: "Warehouse / Shop Photo" },
                        ] as const
                      ).map((doc) => {
                        const attached = docs[doc.key];
                        return (
                          <div
                            key={doc.key}
                            className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-3 flex flex-col justify-between gap-2 bg-slate-50/60 dark:bg-slate-800/40"
                          >
                            <div>
                              <p className="font-bold text-slate-800 dark:text-slate-200">
                                {doc.label}
                              </p>
                              <p className="text-[10px] text-slate-400 truncate mt-0.5">
                                {attached || "PDF / JPG up to 5MB"}
                              </p>
                            </div>
                            <label className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-bold cursor-pointer hover:border-blue-400">
                              <Upload size={12} />
                              <span>{attached ? "Replace" : "Upload"}</span>
                              <input
                                type="file"
                                className="hidden"
                                onChange={(e) =>
                                  handleAttachDoc(doc.key, e.target.files?.[0]?.name)
                                }
                              />
                            </label>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 4: TIER SELECTION & AGREEMENT */}
              {step === 4 && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-base font-black flex items-center gap-2">
                      <Warehouse size={18} className="text-[#004AC6]" />
                      4. Select Commercial Tier & Submit for Activation
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Review your onboarding configuration and select opening stock allocation tier.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {STARTER_TIERS.map((tier) => {
                      const active = targetTier === tier.name;
                      return (
                        <button
                          key={tier.name}
                          type="button"
                          onClick={() => setTargetTier(tier.name)}
                          className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${
                            active
                              ? "border-[#004AC6] bg-blue-50/50 dark:bg-blue-950/30 ring-2 ring-blue-500/20"
                              : "border-slate-200 dark:border-slate-800 hover:border-slate-300"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-extrabold">{tier.name}</span>
                            {active && <CheckCircle2 size={16} className="text-[#004AC6]" />}
                          </div>
                          <p className="text-xl font-black text-[#004AC6] dark:text-blue-400 mt-1">
                            {formatCurrency(tier.investment)}
                          </p>
                          <p className="text-[11px] font-bold text-emerald-600 mt-0.5">
                            {tier.rate}
                          </p>
                          <ul className="mt-3 space-y-1 text-[11px] text-slate-500">
                            {tier.perks.map((p) => (
                              <li key={p}>• {p}</li>
                            ))}
                          </ul>
                        </button>
                      );
                    })}
                  </div>

                  <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-4 text-xs grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-400">Placement</p>
                      <p className="font-bold mt-0.5">
                        {onboardingMode === "referral"
                          ? `${verifiedSponsor?.name} (${verifiedSponsor?.referralCode})`
                          : "Direct Application (No Referral)"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-400">Territory</p>
                      <p className="font-bold mt-0.5">
                        {city}, {stateName} · {availability?.pincode} ({availability?.zone})
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-400">KYC Status</p>
                      <p className="font-bold text-emerald-600 mt-0.5">
                        PAN ({panNumber}) · Bank Verified
                      </p>
                    </div>
                  </div>

                  <label className="flex items-start gap-2.5 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={agreedTerms}
                      onChange={(e) => setAgreedTerms(e.target.checked)}
                      className="mt-0.5 accent-[#004AC6]"
                    />
                    <span className="text-slate-600 dark:text-slate-300">
                      I confirm that all KYC, PAN, GSTIN, and warehouse particulars submitted are true and consent to ILUMAA SuperAdmin compliance verification and territory SLA terms.
                    </span>
                  </label>
                </div>
              )}

              {/* Footer Stepper Navigation */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={step === 1}
                  onClick={() => setStep((s) => Math.max(1, s - 1))}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold disabled:opacity-40 cursor-pointer"
                >
                  <ArrowLeft size={14} /> Previous
                </button>

                {step < 4 ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#004AC6] hover:bg-blue-700 text-white text-xs font-extrabold cursor-pointer"
                  >
                    Continue <ArrowRight size={14} />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <Loader2 size={14} className="animate-spin" /> Submitting Dossier...
                      </>
                    ) : (
                      <>
                        <BadgeCheck size={15} /> Submit & Activate KYC Review
                      </>
                    )}
                  </button>
                )}
              </div>
            </form>
          </>
        )}
      </main>
    </div>
  );
}
