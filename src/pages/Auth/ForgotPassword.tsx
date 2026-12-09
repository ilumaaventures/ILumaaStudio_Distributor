import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
} from "lucide-react";
import toast from "react-hot-toast";

import iconImg from "../../assets/images/icon.png";
import impowerImg from "../../assets/images/impower.png";
import { useTheme } from "../../context/ThemeContext";
import { forgotPassword, resetPassword, verifyOTP } from "../../api/authApi";
import { extractApiError } from "../../api/baseApi";

export default function ForgotPassword() {
  const navigate = useNavigate();
  const { isDarkMode, toggleTheme } = useTheme();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [formData, setFormData] = useState({
    email: "",
    otp: "",
    password: "",
    confirmPassword: "",
  });
  const [resetToken, setResetToken] = useState("");

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name } = e.target;
    let { value } = e.target;
    if (name === "email" || e.target.type === "email") {
      value = value.toLowerCase();
    } else if (name === "otp") {
      value = value.replace(/\D/g, "");
    }
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSendOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = formData.email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      toast.error("Please enter your registered email address");
      return;
    }

    try {
      setLoading(true);
      const res = await forgotPassword(cleanEmail);
      toast.success(res?.message || "Verification code sent to your email!");
      setFormData((prev) => ({ ...prev, email: cleanEmail }));
      setStep(2);
    } catch (err) {
      toast.error(extractApiError(err, "Failed to send verification code"));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanOtp = formData.otp.trim();
    if (!cleanOtp || cleanOtp.length < 4) {
      toast.error("Please enter the complete verification code");
      return;
    }

    try {
      setLoading(true);
      const res = await verifyOTP(formData.email.trim(), cleanOtp);
      if (res?.resetToken) {
        setResetToken(res.resetToken);
      }
      toast.success(res?.message || "OTP verified successfully!");
      setStep(3);
    } catch (err) {
      toast.error(extractApiError(err, "Invalid or expired OTP"));
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.password || formData.password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    try {
      setLoading(true);
      const res = await resetPassword(resetToken, formData.password);
      toast.success(
        res?.message ||
          "Password reset successfully! Please login with your new password.",
      );
      navigate("/login");
    } catch (err) {
      toast.error(extractApiError(err, "Failed to reset password"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f8fa] dark:bg-slate-950 font-sans text-slate-800 dark:text-slate-100 flex flex-col justify-between p-4 sm:p-6 lg:p-8 transition-colors">
      {/* Top Header Bar */}
      <header className="max-w-7xl mx-auto w-full flex items-center justify-between shrink-0 pb-2 mb-3 border-b border-slate-200/60 dark:border-slate-800">
        <Link to="/login" className="flex items-center gap-2.5">
          <img
            src={iconImg}
            alt="ILUMAA Studio Logo"
            className="w-8 h-8 rounded-lg object-cover shadow-sm bg-white dark:bg-slate-800"
          />
          <div>
            <h1 className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-lg">
              ILUMAA
              <span className="text-[#0f766e] dark:text-teal-400">Studio</span>
            </h1>
          </div>
        </Link>

        <div className="flex items-center gap-3">
          <span className="hidden sm:inline text-xs sm:text-sm font-serif italic text-slate-700 dark:text-slate-300">
            Stronger Together,{" "}
            <span className="text-rose-500 font-bold">Better Every Day.</span>
          </span>
          <button
            onClick={toggleTheme}
            type="button"
            className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 cursor-pointer"
            title="Toggle Theme"
          >
            {isDarkMode ? (
              <Sun size={15} className="text-amber-400" />
            ) : (
              <Moon size={15} />
            )}
          </button>
        </div>
      </header>

      {/* Main 2-Column Showcase Container */}
      <main className="max-w-7xl mx-auto w-full flex-1 flex items-center justify-center py-4 sm:py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch w-full">
          {/* Left Column: Password Reset Card (Col Span 5) */}
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-3xl p-7 sm:p-9 lg:p-10 shadow-xl border border-slate-100/90 dark:border-slate-800 flex flex-col justify-between w-full max-w-md mx-auto lg:max-w-none">
            <div>
              {/* Step indicator & Back link */}
              <div className="flex items-center justify-between mb-6 sm:mb-8">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 rounded-full text-xs font-bold shadow-2xs">
                  <ShieldCheck
                    size={14}
                    className="text-emerald-600 dark:text-emerald-400"
                  />
                  <span>Step {step} of 3</span>
                </span>

                <Link
                  to="/login"
                  className="flex items-center gap-1 text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition"
                >
                  <ArrowLeft size={14} />
                  <span>Back to Login</span>
                </Link>
              </div>

              {/* STEP 1: EMAIL REQUEST */}
              {step === 1 && (
                <div>
                  <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                    Forgot Password?
                  </h1>
                  <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm font-medium mt-1.5 mb-6 leading-relaxed">
                    Enter your registered distributor email address and we'll
                    send a secure OTP verification code.
                  </p>

                  <form onSubmit={handleSendOTP} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                        Email Address
                      </label>
                      <div className="relative flex items-center bg-[#f0f4ff]/50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus-within:border-emerald-500 focus-within:bg-white dark:focus-within:bg-slate-800 rounded-2xl px-3.5 py-3 transition shadow-2xs">
                        <Mail
                          size={18}
                          className="text-slate-400 mr-2.5 shrink-0"
                        />
                        <input
                          type="email"
                          name="email"
                          value={formData.email}
                          onChange={handleChange}
                          placeholder="distributor@company.com"
                          required
                          className="w-full bg-transparent text-xs sm:text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 outline-none"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full bg-[#135d4e] hover:bg-[#0e483c] active:scale-[0.99] text-white py-3.5 px-6 rounded-2xl font-bold text-xs sm:text-sm uppercase tracking-wider transition shadow-md hover:shadow-lg disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2 mt-4"
                    >
                      {loading ? (
                        <>
                          <Loader2 size={16} className="animate-spin" />
                          <span>Sending Code...</span>
                        </>
                      ) : (
                        <>
                          <span>Send Verification Code</span>
                          <ArrowRight size={16} />
                        </>
                      )}
                    </button>
                  </form>
                </div>
              )}

              {/* STEP 2: OTP VERIFICATION */}
              {step === 2 && (
                <div>
                  <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                    Verify Security Code
                  </h1>
                  <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm font-medium mt-1.5 mb-6 leading-relaxed">
                    We sent a verification code to{" "}
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      {formData.email}
                    </span>
                    . Enter it below to proceed.
                  </p>

                  <form onSubmit={handleVerifyOTP} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                        Verification Code (OTP)
                      </label>
                      <div className="relative flex items-center bg-[#f0f4ff]/50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus-within:border-emerald-500 focus-within:bg-white dark:focus-within:bg-slate-800 rounded-2xl px-3.5 py-3 transition shadow-2xs">
                        <KeyRound
                          size={18}
                          className="text-slate-400 mr-2.5 shrink-0"
                        />
                        <input
                          type="text"
                          name="otp"
                          value={formData.otp}
                          onChange={handleChange}
                          placeholder="e.g. 123456"
                          maxLength={6}
                          required
                          className="w-full bg-transparent text-xs sm:text-sm font-bold text-slate-900 dark:text-white tracking-widest outline-none"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full bg-[#135d4e] hover:bg-[#0e483c] active:scale-[0.99] text-white py-3.5 px-6 rounded-2xl font-bold text-xs sm:text-sm uppercase tracking-wider transition shadow-md hover:shadow-lg disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2 mt-4"
                    >
                      {loading ? (
                        <>
                          <Loader2 size={16} className="animate-spin" />
                          <span>Verifying...</span>
                        </>
                      ) : (
                        <>
                          <span>Verify &amp; Proceed</span>
                          <ArrowRight size={16} />
                        </>
                      )}
                    </button>

                    <div className="text-center pt-2 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="text-xs font-bold text-slate-500 hover:underline cursor-pointer"
                      >
                        Change Email
                      </button>
                      <button
                        type="button"
                        onClick={handleSendOTP}
                        className="text-xs font-bold text-[#135d4e] dark:text-emerald-400 hover:underline cursor-pointer"
                      >
                        Didn't receive code? Resend
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* STEP 3: RESET PASSWORD */}
              {step === 3 && (
                <div>
                  <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                    Set New Password
                  </h1>
                  <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm font-medium mt-1.5 mb-6 leading-relaxed">
                    Create a strong, unique password for your distributor hub
                    account.
                  </p>

                  <form onSubmit={handleResetPassword} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                        New Password
                      </label>
                      <div className="relative flex items-center bg-[#f0f4ff]/50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus-within:border-emerald-500 focus-within:bg-white dark:focus-within:bg-slate-800 rounded-2xl px-3.5 py-3 transition shadow-2xs">
                        <Lock
                          size={18}
                          className="text-slate-400 mr-2.5 shrink-0"
                        />
                        <input
                          type={showPassword ? "text" : "password"}
                          name="password"
                          value={formData.password}
                          onChange={handleChange}
                          placeholder="At least 6 characters"
                          required
                          className="w-full bg-transparent text-xs sm:text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="text-slate-400 hover:text-slate-600 focus:outline-none p-1 cursor-pointer"
                        >
                          {showPassword ? (
                            <EyeOff size={16} />
                          ) : (
                            <Eye size={16} />
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                        Confirm New Password
                      </label>
                      <div className="relative flex items-center bg-[#f0f4ff]/50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus-within:border-emerald-500 focus-within:bg-white dark:focus-within:bg-slate-800 rounded-2xl px-3.5 py-3 transition shadow-2xs">
                        <Lock
                          size={18}
                          className="text-slate-400 mr-2.5 shrink-0"
                        />
                        <input
                          type={showConfirmPassword ? "text" : "password"}
                          name="confirmPassword"
                          value={formData.confirmPassword}
                          onChange={handleChange}
                          placeholder="Re-enter new password"
                          required
                          className="w-full bg-transparent text-xs sm:text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 outline-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setShowConfirmPassword(!showConfirmPassword)
                          }
                          className="text-slate-400 hover:text-slate-600 focus:outline-none p-1 cursor-pointer"
                        >
                          {showConfirmPassword ? (
                            <EyeOff size={16} />
                          ) : (
                            <Eye size={16} />
                          )}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full bg-[#135d4e] hover:bg-[#0e483c] active:scale-[0.99] text-white py-3.5 px-6 rounded-2xl font-bold text-xs sm:text-sm uppercase tracking-wider transition shadow-md hover:shadow-lg disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2 mt-4"
                    >
                      {loading ? (
                        <>
                          <Loader2 size={16} className="animate-spin" />
                          <span>Updating Password...</span>
                        </>
                      ) : (
                        <>
                          <span>Reset Password</span>
                          <ArrowRight size={16} />
                        </>
                      )}
                    </button>
                  </form>
                </div>
              )}
            </div>

            {/* Footer Text */}
            <p className="text-center text-xs text-slate-500 dark:text-slate-400 mt-6 pt-2">
              Remember your password?{" "}
              <Link
                to="/login"
                className="font-bold text-[#135d4e] dark:text-emerald-400 hover:underline"
              >
                Log In
              </Link>
            </p>
          </div>

          {/* Right Column: Empower Entrepreneur Showcase (Col Span 7) */}
          <div className="lg:col-span-7 hidden lg:flex rounded-3xl overflow-hidden shadow-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 h-full min-h-[560px] items-center justify-center relative">
            <img
              src={impowerImg}
              alt="Empower Entrepreneur - Build. Grow. Succeed."
              className="w-full h-full object-cover object-center rounded-3xl absolute inset-0"
            />
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="text-center py-2 text-[11px] text-slate-400 shrink-0">
        &copy; {new Date().getFullYear()} ILumaa Distributor Network. All rights
        reserved.
      </footer>
    </div>
  );
}
