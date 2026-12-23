import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  Building2,
  CheckCircle2,
  CreditCard,
  Eye,
  EyeOff,
  GitBranch,
  Landmark,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Moon,
  Network,
  Phone,
  ShieldCheck,
  Sparkles,
  Sun,
  UserRound,
  Warehouse,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { getStudioBaseUrl } from "../../utils/studioLinks";

import iconImg from "../../assets/images/icon.png";
import { useTheme } from "../../context/ThemeContext";
import { useAppDispatch } from "../../redux/store";
import { hydrateDistributorSession } from "../../redux/authActions";
import {
  checkTerritoryAvailabilityService,
  registerDistributorService,
  sendOTP,
  verifyOTP,
  verifyReferralService,
} from "../../api/authApi";
import { extractApiError } from "../../api/baseApi";

const TARGET_TIERS = [
  {
    name: "Local Retail Stockist",
    investment: 25000,
    rate: "12% Direct + 1.5% Flow",
    perks: [
      "50+ Fast-Moving SKUs",
      "Studio Referral URLs",
      "Local Territory Protection",
    ],
  },
  {
    name: "District Distribution Lead",
    investment: 75000,
    rate: "15% Direct + 2.5%–4% Flow",
    perks: [
      "District Warehouse Code",
      "B2B Credit Line ₹2.5L",
      "Onboard Stockists Under You",
    ],
  },
  {
    name: "State Sub-Hub",
    investment: 250000,
    rate: "18% Direct + Up to 7% Flow",
    perks: [
      "Multi-District Dispatch Hub",
      "Credit Line ₹10L+",
      "Priority Factory Allocation",
    ],
  },
];

const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function JoinDistributor() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { isDarkMode, toggleTheme } = useTheme();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [distributorType, setDistributorType] = useState<
    "INDIVIDUAL" | "BUSINESS"
  >("INDIVIDUAL");
  const [onboardingMode, setOnboardingMode] = useState<"referral" | "direct">(
    searchParams.get("ref") ? "referral" : "direct",
  );
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const studioUrl = getStudioBaseUrl();

  const [formData, setFormData] = useState({
    // Step 1: Account & Channel
    fullName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    referralCode: searchParams.get("ref")?.trim().toUpperCase() || "",
    // Step 2: Profile & Territory
    businessName: "",
    entityType: "Proprietorship",
    address: "",
    city: "",
    state: "",
    pincode: "",
    // Step 3: Tax, Bank & Tier
    panNumber: "",
    gstExempt: false,
    gstin: "",
    bankHolderName: "",
    bankName: "",
    bankAccountNumber: "",
    ifscCode: "",
    targetTier: "District Distribution Lead",
    agreedTerms: false,
  });

  const [sponsor, setSponsor] = useState<{
    name: string;
    distributorId: string;
    zone: string;
  } | null>(null);
  const [checkingRef, setCheckingRef] = useState(false);

  const [availability, setAvailability] = useState<{
    serviceable: boolean;
    zone: string;
    nearestHub: string;
  } | null>(null);
  const [checkingPin, setCheckingPin] = useState(false);

  const [submittedData, setSubmittedData] = useState<{
    distributorCode: string;
    ownReferralCode: string;
    welcomeMessage: string;
    authenticated: boolean;
  } | null>(null);

  // Email OTP Verification states
  const [isEmailVerified, setIsEmailVerified] = useState(false);
  const [verifiedEmail, setVerifiedEmail] = useState("");
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [otpCode, setOtpCode] = useState(["", "", "", "", "", ""]);
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [otpTimer, setOtpTimer] = useState(0);
  const [otpError, setOtpError] = useState("");

  useEffect(() => {
    if (otpTimer <= 0) return;
    const interval = setInterval(() => {
      setOtpTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [otpTimer]);

  // Automatic debounced referral code verification
  useEffect(() => {
    if (onboardingMode !== "referral") return;
    const clean = (formData.referralCode || "").trim().toUpperCase();
    if (clean.length < 4) return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        setCheckingRef(true);
        const res = await verifyReferralService(clean);
        if (active && res?.sponsor) {
          setSponsor(res.sponsor);
        }
      } catch {
        if (active) setSponsor(null);
      } finally {
        if (active) setCheckingRef(false);
      }
    }, 450);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [formData.referralCode, onboardingMode]);

  // Automatic debounced 6-digit PIN code serviceability check
  useEffect(() => {
    const cleanPin = (formData.pincode || "").replace(/\D/g, "");
    if (cleanPin.length !== 6) return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        setCheckingPin(true);
        const res = await checkTerritoryAvailabilityService(
          cleanPin,
          formData.targetTier,
        );
        if (active && res?.serviceable) {
          setAvailability(res);
        }
      } catch {
        if (active) setAvailability(null);
      } finally {
        if (active) setCheckingPin(false);
      }
    }, 450);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [formData.pincode, formData.targetTier]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name } = e.target;
    let { value } = e.target;
    if (name === "email") {
      value = value.toLowerCase();
      if (isEmailVerified && value.trim() !== verifiedEmail) {
        setIsEmailVerified(false);
        setVerifiedEmail("");
      }
    }
    if (name === "pincode") {
      value = value.replace(/\D/g, "").slice(0, 6);
      if (value.length < 6) setAvailability(null);
    }
    if (name === "bankAccountNumber") {
      value = value.replace(/\D/g, "").slice(0, 18);
    }
    if (
      name === "gstin" ||
      name === "panNumber" ||
      name === "referralCode" ||
      name === "ifscCode"
    ) {
      value = value.toUpperCase();
    }
    if (name === "referralCode" && value.trim().length < 4) {
      setSponsor(null);
    }
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const validateStep1 = (): boolean => {
    if (onboardingMode === "referral" && !formData.referralCode.trim()) {
      toast.error(
        "Please enter a sponsor referral code or switch to Direct Registration.",
      );
      return false;
    }
    if (onboardingMode === "referral" && !sponsor) {
      toast.error("Please enter a valid verified referral code.");
      return false;
    }
    if (!formData.fullName.trim() || formData.fullName.trim().length < 2) {
      toast.error("Please enter your full name.");
      return false;
    }
    if (!EMAIL_REGEX.test(formData.email.trim())) {
      toast.error("Please enter a valid email address.");
      return false;
    }
    const phoneDigits = formData.phone.replace(/\D/g, "");
    if (phoneDigits.length < 10) {
      toast.error("Please enter a valid 10-digit mobile number.");
      return false;
    }
    if (formData.password.trim().length < 6) {
      toast.error("Password must be at least 6 characters long.");
      return false;
    }
    if (formData.password !== formData.confirmPassword) {
      toast.error("Passwords do not match.");
      return false;
    }
    return true;
  };

  const validateStep2 = (): boolean => {
    if (distributorType === "BUSINESS" && !formData.businessName.trim()) {
      toast.error("Legal Business / Trade Name is required.");
      return false;
    }
    if (!formData.address.trim() || formData.address.trim().length < 5) {
      toast.error(
        distributorType === "BUSINESS"
          ? "Warehouse / Office address is required."
          : "Residential / Operations address is required.",
      );
      return false;
    }
    if (!formData.city.trim() || !formData.state.trim()) {
      toast.error("City and State are required.");
      return false;
    }
    if (!/^\d{6}$/.test(formData.pincode.trim())) {
      toast.error("Please enter a valid 6-digit PIN code.");
      return false;
    }
    return true;
  };

  const validateStep3 = (): boolean => {
    const cleanPan = formData.panNumber.trim().toUpperCase();
    if (!PAN_REGEX.test(cleanPan)) {
      toast.error("Enter a valid 10-character PAN (e.g. ABCDE1234F).");
      return false;
    }
    if (distributorType === "BUSINESS" && !formData.gstExempt) {
      const cleanGst = formData.gstin.trim().toUpperCase();
      if (!GSTIN_REGEX.test(cleanGst)) {
        toast.error("Enter a valid 15-character GSTIN or mark GST Exempt.");
        return false;
      }
    }
    if (!formData.bankHolderName.trim()) {
      toast.error("Bank account holder name is required.");
      return false;
    }
    if (!formData.bankName.trim()) {
      toast.error("Bank name is required.");
      return false;
    }
    if (formData.bankAccountNumber.replace(/\D/g, "").length < 9) {
      toast.error("Enter a valid bank account number (min 9 digits).");
      return false;
    }
    if (!IFSC_REGEX.test(formData.ifscCode.trim().toUpperCase())) {
      toast.error("Enter a valid 11-character IFSC code (e.g. HDFC0000123).");
      return false;
    }
    if (!formData.agreedTerms) {
      toast.error(
        "Please accept the Terms of Service, Privacy Policy, and ILUMAA Distributor Agreement.",
      );
      return false;
    }
    return true;
  };

  const handleInitiateOtp = async () => {
    if (!validateStep1()) return;
    const cleanEmail = formData.email.trim().toLowerCase();
    try {
      setOtpSending(true);
      setOtpError("");
      setOtpCode(["", "", "", "", "", ""]);
      await sendOTP(formData.fullName.trim(), cleanEmail, "registration");
      toast.success(`Verification code sent to ${cleanEmail}`);
      setOtpTimer(60);
      setShowOtpModal(true);
    } catch (err) {
      const msg = extractApiError(err, "Failed to send verification OTP.");
      toast.error(msg);
      setOtpError(msg);
    } finally {
      setOtpSending(false);
    }
  };

  const handleVerifyOtpSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const fullOtp = otpCode.join("").trim();
    if (fullOtp.length !== 6) {
      setOtpError("Please enter the complete 6-digit verification code.");
      return;
    }
    const cleanEmail = formData.email.trim().toLowerCase();
    try {
      setOtpVerifying(true);
      setOtpError("");
      await verifyOTP(cleanEmail, fullOtp);
      toast.success("Email verified successfully! Proceeding to Step 2.");
      setIsEmailVerified(true);
      setVerifiedEmail(cleanEmail);
      setShowOtpModal(false);
      setStep(2);
    } catch (err) {
      const msg = extractApiError(err, "Invalid or expired OTP code.");
      setOtpError(msg);
      toast.error(msg);
    } finally {
      setOtpVerifying(false);
    }
  };

  const handleStep1Proceed = () => {
    if (!validateStep1()) return;
    const cleanEmail = formData.email.trim().toLowerCase();
    if (isEmailVerified && verifiedEmail === cleanEmail) {
      setStep(2);
    } else {
      void handleInitiateOtp();
    }
  };

  const handleOtpDigitChange = (index: number, value: string) => {
    const cleanVal = value.replace(/[^0-9]/g, "");
    if (!cleanVal && value !== "") return;

    const newOtp = [...otpCode];
    if (cleanVal.length > 1) {
      const pasted = cleanVal.slice(0, 6).split("");
      pasted.forEach((d, i) => {
        if (i < 6) newOtp[i] = d;
      });
      setOtpCode(newOtp);
      const nextIdx = Math.min(pasted.length, 5);
      document.getElementById(`distributor-otp-input-${nextIdx}`)?.focus();
      return;
    }

    newOtp[index] = cleanVal;
    setOtpCode(newOtp);
    setOtpError("");

    if (cleanVal && index < 5) {
      document.getElementById(`distributor-otp-input-${index + 1}`)?.focus();
    }
  };

  const handleOtpKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (e.key === "Backspace" && !otpCode[index] && index > 0) {
      document.getElementById(`distributor-otp-input-${index - 1}`)?.focus();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep3()) return;
    if (
      !isEmailVerified ||
      verifiedEmail !== formData.email.trim().toLowerCase()
    ) {
      toast.error("Please verify your email address via OTP first.");
      setStep(1);
      return;
    }

    const tierSpec =
      TARGET_TIERS.find((t) => t.name === formData.targetTier) ||
      TARGET_TIERS[1];
    const cleanAcc = formData.bankAccountNumber.replace(/\D/g, "");
    const maskedAcc = `XXXXXX${cleanAcc.slice(-4)}`;

    try {
      setLoading(true);
      const cleanRef =
        onboardingMode === "referral"
          ? formData.referralCode.trim().toUpperCase()
          : "";

      const res = await registerDistributorService({
        onboardingMode: cleanRef ? "REFERRAL" : "DIRECT",
        referralCode: cleanRef || undefined,
        distributorType,
        fullName: formData.fullName.trim(),
        businessName:
          distributorType === "BUSINESS"
            ? formData.businessName.trim()
            : formData.fullName.trim(),
        entityType:
          distributorType === "BUSINESS"
            ? formData.entityType
            : "Proprietorship",
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim(),
        password: formData.password.trim(),
        address: formData.address.trim(),
        city: formData.city.trim(),
        state: formData.state.trim(),
        pincode: formData.pincode.trim(),
        zone: availability?.zone || undefined,
        targetTier: formData.targetTier,
        starterInvestment: tierSpec.investment,
        acceptsTermsAndPrivacy: formData.agreedTerms,
        agreedTerms: formData.agreedTerms,
        kyc: {
          panNumber: formData.panNumber.trim().toUpperCase(),
          panVerified: true,
          gstExempt:
            distributorType === "INDIVIDUAL" ? true : formData.gstExempt,
          gstin:
            distributorType === "BUSINESS" && !formData.gstExempt
              ? formData.gstin.trim().toUpperCase()
              : "EXEMPT-BELOW-THRESHOLD",
          bankHolderName: formData.bankHolderName.trim(),
          bankName: formData.bankName.trim(),
          bankAccountNumber: cleanAcc,
          bankAccountMasked: maskedAcc,
          ifscCode: formData.ifscCode.trim().toUpperCase(),
        },
      });

      let isAuthed = false;
      if (res?.token && res?.user) {
        isAuthed = Boolean(
          dispatch(hydrateDistributorSession(res.token, res.user)),
        );
      }

      setSubmittedData({
        distributorCode:
          res?.user?.distributorId ||
          res?.distributor?.distributorCode ||
          "DIST-NEW",
        ownReferralCode:
          res?.user?.referralCode || res?.distributor?.ownReferralCode || "",
        welcomeMessage:
          res?.message ||
          "Your distributor hub is registered! You can enter the portal now and upload supporting KYC documents anytime.",
        authenticated: isAuthed,
      });
      toast.success("Distributor registration submitted!");
    } catch (err) {
      toast.error(
        extractApiError(err, "Unable to complete distributor registration."),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAF9] dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur px-4 sm:px-8 py-3.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src={iconImg}
              alt="ILUMAA"
              className="w-9 h-9 rounded-xl object-contain bg-white dark:bg-slate-800 p-1 border border-slate-200 dark:border-slate-700"
            />
            <h1 className="text-base sm:text-lg font-black tracking-tight">
              ILUMAA
              <span className="text-[#135d4e] dark:text-emerald-400">
                Studio
              </span>
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={toggleTheme}
              type="button"
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 cursor-pointer"
              title="Toggle Theme"
            >
              {isDarkMode ? (
                <Sun size={16} className="text-amber-400" />
              ) : (
                <Moon size={16} />
              )}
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

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-8 sm:py-12">
        {submittedData ? (
          <div className="max-w-xl mx-auto bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-8 sm:p-10 shadow-xl text-center space-y-5">
            <div className="mx-auto w-20 h-20 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 flex items-center justify-center ring-8 ring-emerald-50/50">
              <CheckCircle2 size={40} />
            </div>

            <div>
              <h2 className="text-2xl font-black">Registration Complete!</h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-2 leading-relaxed">
                {submittedData.welcomeMessage}
              </p>
            </div>

            <div className="rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 p-4 text-left text-xs space-y-1.5">
              <p>
                <strong>Distributor ID:</strong>{" "}
                <span className="font-mono font-bold text-[#135d4e] dark:text-emerald-400">
                  {submittedData.distributorCode}
                </span>
              </p>
              {submittedData.ownReferralCode && (
                <p>
                  <strong>Your Referral Code:</strong>{" "}
                  <span className="font-mono font-bold">
                    {submittedData.ownReferralCode}
                  </span>
                </p>
              )}
              <p>
                <strong>Account Type:</strong>{" "}
                {distributorType === "BUSINESS"
                  ? "Business Distributor Hub"
                  : "Individual Partner"}
              </p>
            </div>

            <div className="flex flex-wrap justify-center gap-3 pt-2">
              {submittedData.authenticated ? (
                <>
                  <button
                    type="button"
                    onClick={() => navigate("/kyc")}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
                  >
                    <ShieldCheck size={14} /> Upload KYC Documents
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate("/dashboard")}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#135d4e] hover:bg-[#0e483c] text-white text-xs font-extrabold cursor-pointer"
                  >
                    Enter Distributor Portal <ArrowRight size={14} />
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate("/login")}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#135d4e] text-white text-xs font-extrabold cursor-pointer"
                >
                  Go to Sign In <ArrowRight size={14} />
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Left Showcase Column (Matching BusinessRegistration.jsx) */}
            <div className="hidden lg:col-span-4 lg:flex flex-col justify-between space-y-6">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 text-xs font-semibold text-[#135d4e]">
                  <Sparkles size={14} /> Join ILUMAA Distribution Network
                </div>

                <h2 className="mt-4 text-3xl font-black tracking-tight text-slate-900 dark:text-white">
                  {distributorType === "BUSINESS"
                    ? "Scale Your Distribution Hub"
                    : "Start as an Individual Partner"}
                </h2>
                <p className="mt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {distributorType === "BUSINESS"
                    ? "Provide your business entity, warehouse territory, GSTIN, and settlement bank details in 3 guided steps."
                    : "Register quickly with your personal identity, territory address, PAN, and settlement bank account."}
                </p>

                <div className="mt-6 space-y-4">
                  <div className="flex items-start gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
                    <div className="mt-0.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 p-2 text-[#135d4e] dark:text-emerald-400">
                      <Network size={18} />
                    </div>
                    <div>
                      <h4 className="text-xs sm:text-sm font-semibold">
                        Multi-Tier Commission Flow
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Earn direct distributor overrides plus L1–L4 partner
                        &amp; merchant commissions.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
                    <div className="mt-0.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 p-2 text-blue-600">
                      <Warehouse size={18} />
                    </div>
                    <div>
                      <h4 className="text-xs sm:text-sm font-semibold">
                        Automated Territory Routing
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        PIN-code hub assignment and instant Studio catalog
                        attribution links.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Multi-Step Card */}
            <div className="lg:col-span-8 rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-10 shadow-xl">
              {/* Stepper Progress Bar */}
              <div className="mb-8 border-b border-slate-100 dark:border-slate-800 pb-6">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-3">
                  <span
                    className={
                      step >= 1
                        ? "text-[#135d4e] dark:text-emerald-400 font-bold"
                        : ""
                    }
                  >
                    1. Account &amp; Channel
                  </span>
                  <span
                    className={
                      step >= 2
                        ? "text-[#135d4e] dark:text-emerald-400 font-bold"
                        : ""
                    }
                  >
                    2.{" "}
                    {distributorType === "BUSINESS"
                      ? "Business & Territory"
                      : "Address & Territory"}
                  </span>
                  <span
                    className={
                      step >= 3
                        ? "text-[#135d4e] dark:text-emerald-400 font-bold"
                        : ""
                    }
                  >
                    3. Tax, Bank &amp; Tier
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#135d4e] to-teal-500 transition-all duration-300"
                    style={{ width: `${(step / 3) * 100}%` }}
                  />
                </div>
              </div>

              <form
                onSubmit={handleSubmit}
                className="space-y-6 text-xs font-medium"
              >
                {/* STEP 1: Account & Channel */}
                {step === 1 && (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <UserRound size={16} className="text-[#135d4e]" />
                        Step 1: Account Type, Channel &amp; Credentials
                      </h3>

                      <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-1 text-xs font-bold">
                        <button
                          type="button"
                          onClick={() => setDistributorType("INDIVIDUAL")}
                          className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                            distributorType === "INDIVIDUAL"
                              ? "bg-white dark:bg-slate-900 text-[#135d4e] dark:text-emerald-400 shadow-xs"
                              : "text-slate-500"
                          }`}
                        >
                          Individual
                        </button>
                        <button
                          type="button"
                          onClick={() => setDistributorType("BUSINESS")}
                          className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                            distributorType === "BUSINESS"
                              ? "bg-white dark:bg-slate-900 text-[#135d4e] dark:text-emerald-400 shadow-xs"
                              : "text-slate-500"
                          }`}
                        >
                          Business
                        </button>
                      </div>
                    </div>

                    {/* Onboarding Channel */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setOnboardingMode("referral")}
                        className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                          onboardingMode === "referral"
                            ? "border-[#135d4e] bg-emerald-50/40 dark:bg-emerald-950/30"
                            : "border-slate-200 dark:border-slate-700"
                        }`}
                      >
                        <p className="font-bold text-slate-900 dark:text-white">
                          With Sponsor Referral
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Join under an existing distributor sponsor
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOnboardingMode("direct");
                          setSponsor(null);
                        }}
                        className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                          onboardingMode === "direct"
                            ? "border-[#135d4e] bg-emerald-50/40 dark:bg-emerald-950/30"
                            : "border-slate-200 dark:border-slate-700"
                        }`}
                      >
                        <p className="font-bold text-slate-900 dark:text-white">
                          Direct Registration
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Register without a sponsor referral code
                        </p>
                      </button>
                    </div>

                    {onboardingMode === "referral" && (
                      <div>
                        <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">
                          Sponsor Referral Code *
                        </label>
                        <div className="relative">
                          <Award
                            size={16}
                            className="absolute left-3.5 top-3 text-slate-400"
                          />
                          <input
                            type="text"
                            name="referralCode"
                            value={formData.referralCode}
                            onChange={handleChange}
                            placeholder="e.g. ILM-AARAV-001"
                            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#f0f4ff]/30 dark:bg-slate-800 pl-10 pr-10 py-2.5 uppercase outline-none focus:border-[#135d4e] focus:bg-white dark:focus:bg-slate-800"
                          />
                          {checkingRef && (
                            <Loader2
                              size={14}
                              className="animate-spin text-slate-400 absolute right-3.5 top-3.5"
                            />
                          )}
                        </div>
                        {sponsor && (
                          <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5">
                            <CheckCircle2 size={13} className="shrink-0" />
                            <span>
                              Verified Sponsor: {sponsor.name} (
                              {sponsor.distributorId}) · {sponsor.zone} Zone
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">
                          {distributorType === "BUSINESS"
                            ? "Authorized Representative Name *"
                            : "Full Name *"}
                        </label>
                        <div className="relative">
                          <UserRound
                            size={16}
                            className="absolute left-3.5 top-3 text-slate-400"
                          />
                          <input
                            type="text"
                            name="fullName"
                            value={formData.fullName}
                            onChange={handleChange}
                            placeholder="e.g. Rohan Malhotra"
                            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#f0f4ff]/30 dark:bg-slate-800 pl-10 pr-4 py-2.5 outline-none focus:border-[#135d4e] focus:bg-white dark:focus:bg-slate-800"
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="block text-slate-700 dark:text-slate-300 font-semibold">
                            Email Address *
                          </label>
                          {isEmailVerified &&
                          verifiedEmail ===
                            formData.email.trim().toLowerCase() ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 bg-emerald-50 border border-emerald-200/60 px-2 py-0.5 rounded-md">
                              <CheckCircle2 size={12} /> Verified
                            </span>
                          ) : (
                            <span className="text-[11px] font-medium text-amber-600 bg-amber-50 border border-amber-200/60 px-2 py-0.5 rounded-md">
                              Verification Required
                            </span>
                          )}
                        </div>
                        <div className="relative">
                          <Mail
                            size={16}
                            className="absolute left-3.5 top-3 text-slate-400"
                          />
                          <input
                            type="email"
                            name="email"
                            value={formData.email}
                            onChange={handleChange}
                            placeholder="partner@domain.com"
                            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#f0f4ff]/30 dark:bg-slate-800 pl-10 pr-4 py-2.5 outline-none focus:border-[#135d4e] focus:bg-white dark:focus:bg-slate-800"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">
                          Mobile Number *
                        </label>
                        <div className="relative">
                          <Phone
                            size={16}
                            className="absolute left-3.5 top-3 text-slate-400"
                          />
                          <input
                            type="tel"
                            name="phone"
                            value={formData.phone}
                            onChange={handleChange}
                            placeholder="+91 98765 43210"
                            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#f0f4ff]/30 dark:bg-slate-800 pl-10 pr-4 py-2.5 outline-none focus:border-[#135d4e] focus:bg-white dark:focus:bg-slate-800"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">
                          Portal Password (min 6 chars) *
                        </label>
                        <div className="relative">
                          <Lock
                            size={16}
                            className="absolute left-3.5 top-3 text-slate-400"
                          />
                          <input
                            type={showPassword ? "text" : "password"}
                            name="password"
                            value={formData.password}
                            onChange={handleChange}
                            placeholder="Create password"
                            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#f0f4ff]/30 dark:bg-slate-800 pl-10 pr-10 py-2.5 outline-none focus:border-[#135d4e] focus:bg-white dark:focus:bg-slate-800"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
                            className="absolute right-3 top-3 text-slate-400 cursor-pointer"
                          >
                            {showPassword ? (
                              <EyeOff size={15} />
                            ) : (
                              <Eye size={15} />
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">
                          Confirm Password *
                        </label>
                        <input
                          type={showPassword ? "text" : "password"}
                          name="confirmPassword"
                          value={formData.confirmPassword}
                          onChange={handleChange}
                          placeholder="Re-enter password"
                          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#f0f4ff]/30 dark:bg-slate-800 px-3.5 py-2.5 outline-none focus:border-[#135d4e] focus:bg-white dark:focus:bg-slate-800"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end pt-4">
                      <button
                        type="button"
                        disabled={otpSending}
                        onClick={handleStep1Proceed}
                        className="flex items-center gap-2 rounded-xl bg-[#135d4e] hover:bg-[#0e483c] px-6 py-2.5 font-bold text-white shadow-md transition cursor-pointer disabled:opacity-50"
                      >
                        {otpSending ? (
                          <>
                            <Loader2 size={16} className="animate-spin" />
                            <span>Sending OTP...</span>
                          </>
                        ) : isEmailVerified &&
                          verifiedEmail ===
                            formData.email.trim().toLowerCase() ? (
                          <>
                            <span>
                              Continue to{" "}
                              {distributorType === "BUSINESS"
                                ? "Business & Territory"
                                : "Address & Territory"}
                            </span>
                            <ArrowRight size={16} />
                          </>
                        ) : (
                          <>
                            <span>Verify Email &amp; Continue</span>
                            <ArrowRight size={16} />
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 2: Profile & Territory */}
                {step === 2 && (
                  <div className="space-y-5">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <Building2 size={16} className="text-[#135d4e]" />
                      Step 2:{" "}
                      {distributorType === "BUSINESS"
                        ? "Business Entity & Warehouse Territory"
                        : "Personal Address & Territory"}
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {distributorType === "BUSINESS" && (
                        <>
                          <div>
                            <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">
                              Legal Business / Trade Name *
                            </label>
                            <input
                              type="text"
                              name="businessName"
                              value={formData.businessName}
                              onChange={handleChange}
                              placeholder="e.g. Malhotra Logistics LLP"
                              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#f0f4ff]/30 dark:bg-slate-800 px-3.5 py-2.5 outline-none focus:border-[#135d4e] focus:bg-white dark:focus:bg-slate-800"
                            />
                          </div>

                          <div>
                            <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">
                              Entity Legal Structure *
                            </label>
                            <select
                              name="entityType"
                              value={formData.entityType}
                              onChange={handleChange}
                              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#f0f4ff]/30 dark:bg-slate-800 px-3.5 py-2.5 outline-none focus:border-[#135d4e] cursor-pointer"
                            >
                              <option value="Proprietorship">
                                Proprietorship
                              </option>
                              <option value="Partnership Firm">
                                Partnership Firm
                              </option>
                              <option value="LLP">
                                Limited Liability Partnership (LLP)
                              </option>
                              <option value="Private Limited">
                                Private Limited Company
                              </option>
                            </select>
                          </div>
                        </>
                      )}

                      <div className="sm:col-span-2">
                        <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">
                          {distributorType === "BUSINESS"
                            ? "Warehouse / Office Address *"
                            : "Residential / Operations Address *"}
                        </label>
                        <div className="relative">
                          <MapPin
                            size={16}
                            className="absolute left-3.5 top-3 text-slate-400"
                          />
                          <input
                            type="text"
                            name="address"
                            value={formData.address}
                            onChange={handleChange}
                            placeholder="House / Plot No., Street, Area"
                            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#f0f4ff]/30 dark:bg-slate-800 pl-10 pr-4 py-2.5 outline-none focus:border-[#135d4e] focus:bg-white dark:focus:bg-slate-800"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">
                          City *
                        </label>
                        <input
                          type="text"
                          name="city"
                          value={formData.city}
                          onChange={handleChange}
                          placeholder="e.g. Lucknow"
                          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#f0f4ff]/30 dark:bg-slate-800 px-3.5 py-2.5 outline-none focus:border-[#135d4e] focus:bg-white dark:focus:bg-slate-800"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">
                          State *
                        </label>
                        <input
                          type="text"
                          name="state"
                          value={formData.state}
                          onChange={handleChange}
                          placeholder="e.g. Uttar Pradesh"
                          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#f0f4ff]/30 dark:bg-slate-800 px-3.5 py-2.5 outline-none focus:border-[#135d4e] focus:bg-white dark:focus:bg-slate-800"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">
                          PIN Code *
                        </label>
                        <div className="relative">
                          <input
                            type="text"
                            name="pincode"
                            maxLength={6}
                            value={formData.pincode}
                            onChange={handleChange}
                            placeholder="Enter 6-digit PIN code"
                            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#f0f4ff]/30 dark:bg-slate-800 px-3.5 py-2.5 font-mono outline-none focus:border-[#135d4e] focus:bg-white dark:focus:bg-slate-800"
                          />
                          {checkingPin && (
                            <Loader2
                              size={14}
                              className="animate-spin text-slate-400 absolute right-3.5 top-3.5"
                            />
                          )}
                        </div>
                        {availability && (
                          <p className="mt-1.5 text-[11px] font-semibold text-emerald-600">
                            ✓ Serviceable: {availability.zone} Zone ·{" "}
                            {availability.nearestHub}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex justify-between pt-4">
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-5 py-2.5 font-bold text-slate-600 dark:text-slate-300 transition hover:bg-slate-50 cursor-pointer"
                      >
                        <ArrowLeft size={16} /> Back
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (validateStep2()) setStep(3);
                        }}
                        className="flex items-center gap-2 rounded-xl bg-[#135d4e] hover:bg-[#0e483c] px-6 py-2.5 font-bold text-white shadow-md transition cursor-pointer"
                      >
                        <span>Continue to Tax &amp; Bank</span>
                        <ArrowRight size={16} />
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 3: Tax, Bank & Tier */}
                {step === 3 && (
                  <div className="space-y-5">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <CreditCard size={16} className="text-[#135d4e]" />
                      Step 3:{" "}
                      {distributorType === "BUSINESS"
                        ? "Tax (PAN / GSTIN), Bank & Partner Tier"
                        : "PAN, Settlement Bank & Partner Tier"}
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">
                          {distributorType === "BUSINESS"
                            ? "Business / Proprietor PAN *"
                            : "PAN Number *"}
                        </label>
                        <input
                          type="text"
                          name="panNumber"
                          maxLength={10}
                          value={formData.panNumber}
                          onChange={handleChange}
                          placeholder="ABCDE1234F"
                          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#f0f4ff]/30 dark:bg-slate-800 px-3.5 py-2.5 font-mono font-bold uppercase outline-none focus:border-[#135d4e]"
                        />
                      </div>

                      {distributorType === "BUSINESS" && (
                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <label className="text-slate-700 dark:text-slate-300 font-semibold">
                              GSTIN {formData.gstExempt ? "(Exempt)" : "*"}
                            </label>
                            <label className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={formData.gstExempt}
                                onChange={(e) =>
                                  setFormData((prev) => ({
                                    ...prev,
                                    gstExempt: e.target.checked,
                                  }))
                                }
                              />
                              Turnover Exempt
                            </label>
                          </div>
                          <input
                            type="text"
                            name="gstin"
                            maxLength={15}
                            disabled={formData.gstExempt}
                            value={
                              formData.gstExempt ? "EXEMPT" : formData.gstin
                            }
                            onChange={handleChange}
                            placeholder="07AAACI1122D1Z8"
                            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#f0f4ff]/30 dark:bg-slate-800 px-3.5 py-2.5 font-mono font-bold uppercase outline-none focus:border-[#135d4e] disabled:opacity-60"
                          />
                        </div>
                      )}

                      <div>
                        <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">
                          Account Holder Name *
                        </label>
                        <div className="relative">
                          <Landmark
                            size={15}
                            className="absolute left-3.5 top-3 text-slate-400"
                          />
                          <input
                            type="text"
                            name="bankHolderName"
                            value={formData.bankHolderName}
                            onChange={handleChange}
                            placeholder="Legal account holder name"
                            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#f0f4ff]/30 dark:bg-slate-800 pl-10 pr-3.5 py-2.5 outline-none focus:border-[#135d4e]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">
                          Bank Name *
                        </label>
                        <input
                          type="text"
                          name="bankName"
                          value={formData.bankName}
                          onChange={handleChange}
                          placeholder="e.g. HDFC Bank / SBI"
                          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#f0f4ff]/30 dark:bg-slate-800 px-3.5 py-2.5 outline-none focus:border-[#135d4e]"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">
                          Bank Account Number *
                        </label>
                        <input
                          type="text"
                          name="bankAccountNumber"
                          value={formData.bankAccountNumber}
                          onChange={handleChange}
                          placeholder="Account number"
                          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#f0f4ff]/30 dark:bg-slate-800 px-3.5 py-2.5 font-mono outline-none focus:border-[#135d4e]"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1.5">
                          IFSC Code *
                        </label>
                        <input
                          type="text"
                          name="ifscCode"
                          maxLength={11}
                          value={formData.ifscCode}
                          onChange={handleChange}
                          placeholder="HDFC0000123"
                          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#f0f4ff]/30 dark:bg-slate-800 px-3.5 py-2.5 font-mono font-bold uppercase outline-none focus:border-[#135d4e]"
                        />
                      </div>
                    </div>

                    {/* Tier Cards */}
                    <div className="space-y-2 pt-2">
                      <label className="block text-slate-700 dark:text-slate-300 font-semibold">
                        Select Distributor Tier *
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {TARGET_TIERS.map((t) => {
                          const selected = formData.targetTier === t.name;
                          return (
                            <button
                              key={t.name}
                              type="button"
                              onClick={() =>
                                setFormData((prev) => ({
                                  ...prev,
                                  targetTier: t.name,
                                }))
                              }
                              className={`text-left p-3.5 rounded-2xl border transition cursor-pointer ${
                                selected
                                  ? "border-[#135d4e] bg-emerald-50/30 dark:bg-emerald-950/30 ring-2 ring-[#135d4e]"
                                  : "border-slate-200 dark:border-slate-700"
                              }`}
                            >
                              <p className="font-bold text-slate-900 dark:text-white">
                                {t.name}
                              </p>
                              <p className="text-[11px] font-bold text-[#135d4e] dark:text-emerald-400 mt-1">
                                {t.rate}
                              </p>
                              <ul className="mt-2 space-y-0.5 text-[10px] text-slate-500">
                                {t.perks.map((p) => (
                                  <li key={p}>• {p}</li>
                                ))}
                              </ul>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 p-3 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.agreedTerms}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            agreedTerms: e.target.checked,
                          }))
                        }
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-[#135d4e] cursor-pointer shrink-0"
                      />
                      <span className="text-slate-600 dark:text-slate-300 leading-relaxed">
                        I confirm all tax, bank, and territory details are
                        accurate and accept the{" "}
                        <a
                          href={`${studioUrl}/terms`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="font-semibold text-[#135d4e] dark:text-emerald-400 underline-offset-2 hover:underline"
                        >
                          Terms of Service
                        </a>
                        ,{" "}
                        <a
                          href={`${studioUrl}/privacy`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="font-semibold text-[#135d4e] dark:text-emerald-400 underline-offset-2 hover:underline"
                        >
                          Privacy Policy
                        </a>
                        , and{" "}
                        <a
                          href={`${studioUrl}/distributor-agreement`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="font-semibold text-[#135d4e] dark:text-emerald-400 underline-offset-2 hover:underline"
                        >
                          ILUMAA Distributor Agreement
                        </a>
                        .
                      </span>
                    </label>

                    <div className="flex justify-between pt-4">
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-5 py-2.5 font-bold text-slate-600 dark:text-slate-300 transition hover:bg-slate-50 cursor-pointer"
                      >
                        <ArrowLeft size={16} /> Back
                      </button>
                      <button
                        type="submit"
                        disabled={loading}
                        className="flex items-center gap-2 rounded-xl bg-[#135d4e] hover:bg-[#0e483c] px-6 py-2.5 font-bold text-white shadow-md transition cursor-pointer disabled:opacity-60"
                      >
                        {loading ? (
                          <>
                            <Loader2 size={15} className="animate-spin" />
                            <span>Submitting Application...</span>
                          </>
                        ) : (
                          <>
                            <GitBranch size={15} />
                            <span>Complete Registration</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </form>
            </div>
          </div>
        )}
      </main>

      {/* Email OTP Verification Modal */}
      {showOtpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 sm:p-8 text-center shadow-2xl space-y-5">
            <button
              type="button"
              onClick={() => setShowOtpModal(false)}
              className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              <X size={18} />
            </button>

            <div className="w-16 h-16 rounded-2xl bg-teal-50 dark:bg-emerald-950/60 text-[#135d4e] dark:text-emerald-400 flex items-center justify-center mx-auto ring-8 ring-teal-50/50 dark:ring-emerald-950/30">
              <Mail size={28} />
            </div>

            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-[#135d4e] dark:text-emerald-400 bg-teal-50 dark:bg-emerald-950/50 px-3 py-1 rounded-full border border-teal-100 dark:border-emerald-900">
                Email Ownership Verification
              </span>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mt-2">
                Verify Partner Email
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed max-w-xs mx-auto">
                We&apos;ve sent a 6-digit verification code to{" "}
                <strong className="text-slate-800 dark:text-slate-200">
                  {formData.email}
                </strong>
                . Enter the code below to continue.
              </p>
            </div>

            <div className="flex items-center justify-center gap-2 sm:gap-2.5">
              {otpCode.map((digit, idx) => (
                <input
                  key={idx}
                  id={`distributor-otp-input-${idx}`}
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={digit}
                  onChange={(e) => handleOtpDigitChange(idx, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                  className="w-11 h-12 sm:w-12 sm:h-14 text-center text-xl font-black rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:border-[#135d4e] focus:bg-white dark:focus:bg-slate-800 focus:ring-2 focus:ring-[#135d4e]/20 transition"
                />
              ))}
            </div>

            {otpError && (
              <p className="text-xs text-rose-500 font-bold flex items-center justify-center gap-1">
                <AlertCircle size={13} />
                {otpError}
              </p>
            )}

            <button
              type="button"
              disabled={otpVerifying || otpCode.join("").length !== 6}
              onClick={() => void handleVerifyOtpSubmit()}
              className="w-full py-3.5 rounded-xl bg-[#135d4e] hover:bg-[#0e483c] text-white font-bold text-sm flex items-center justify-center gap-2 transition disabled:opacity-50 cursor-pointer shadow-md"
            >
              {otpVerifying ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Verifying Code...</span>
                </>
              ) : (
                <>
                  <span>Verify &amp; Proceed to Step 2</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>

            <div className="text-xs text-slate-500 dark:text-slate-400">
              {otpTimer > 0 ? (
                <span>
                  Resend code in{" "}
                  <strong className="text-slate-700 dark:text-slate-200">
                    {otpTimer}s
                  </strong>
                </span>
              ) : (
                <button
                  type="button"
                  disabled={otpSending}
                  onClick={() => void handleInitiateOtp()}
                  className="text-[#135d4e] dark:text-emerald-400 font-bold hover:underline cursor-pointer"
                >
                  Didn&apos;t receive the code? Resend OTP
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
