import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  Building2,
  Sun,
  Moon,
  Sparkles,
} from "lucide-react";
import toast from "react-hot-toast";

import { useAppDispatch, useAppSelector } from "../../redux/store";
import { loginDemoDistributor, loginUser } from "../../redux/authActions";
import { useTheme } from "../../context/ThemeContext";
import { loginSchema } from "../../schemas/distributorSchemas";
import iconImg from "../../assets/images/icon.png";
import impowerImg from "../../assets/images/impower.png";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const { isDarkMode, toggleTheme } = useTheme();

  const { loading, error } = useAppSelector((state) => state.auth);

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [validationError, setValidationError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const from =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ||
    "/dashboard";

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name } = e.target;
    let { value } = e.target;
    if (name === "email" || e.target.type === "email") {
      value = value.toLowerCase();
    }
    setValidationError(null);
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const parsed = loginSchema.safeParse({
      email: formData.email,
      password: formData.password,
      rememberMe,
    });
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message || "Invalid credentials";
      setValidationError(msg);
      toast.error(msg);
      return;
    }

    try {
      await dispatch(loginUser(parsed.data));
      toast.success("Welcome to ILUMAA Distributor Portal!");
      navigate(from, { replace: true });
    } catch {
      // Error stored in Redux state
    }
  };

  const handleDemoAccess = () => {
    dispatch(loginDemoDistributor());
    toast.success("Signed in with Demo Distributor Hub");
    navigate(from, { replace: true });
  };

  return (
    <div className="min-h-screen w-full bg-slate-50 dark:bg-slate-950 font-sans text-slate-800 dark:text-slate-100 flex flex-col justify-between p-3 sm:p-5 lg:p-8 transition-colors duration-200">
      <div className="max-w-7xl mx-auto w-full flex-1 flex flex-col justify-between">
        {/* Top Header Bar */}
        <header className="flex items-center justify-between shrink-0 pb-3 mb-4 border-b border-slate-200/70 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <img
              src={iconImg}
              alt="ILUMAA"
              className="w-9 h-9 rounded-xl object-contain bg-white dark:bg-slate-800 p-1 shadow-xs border border-slate-200 dark:border-slate-700"
            />
            <div>
              <h1 className="text-base sm:text-lg font-black tracking-tight text-slate-900 dark:text-white">
                ILUMAA
                <span className="text-[#004AC6] dark:text-blue-400">
                  Distributor
                </span>
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={toggleTheme}
              type="button"
              className="p-2 rounded-xl text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-2xs transition-all cursor-pointer"
              title={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
              {isDarkMode ? (
                <Sun size={17} className="text-amber-400" />
              ) : (
                <Moon size={17} />
              )}
            </button>
            <span className="hidden sm:inline-block text-xs font-medium text-slate-500 dark:text-slate-400">
              Enterprise Fulfillment &{" "}
              <span className="text-[#004AC6] dark:text-blue-400 font-bold">
                Network Operations
              </span>
            </span>
          </div>
        </header>

        {/* 2-Column Main Layout */}
        <div className="w-full flex-1 flex items-center py-4">
          <div className="grid w-full grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="order-1 flex h-full flex-col justify-center lg:col-span-5">
              <div className="flex flex-1 flex-col justify-center rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-xl shadow-slate-200/50 dark:shadow-none">
                <div className="mb-6 text-center">
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-[#004AC6] dark:text-blue-400 mb-3 border border-blue-100 dark:border-blue-900/50">
                    <Building2 size={24} />
                  </div>
                  <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                    Distributor Sign In
                  </h2>
                  <p className="mt-1 text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">
                    Access warehouse inventory, wholesale orders & MLM network
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="mb-1.5 block px-1 text-xs font-bold text-slate-700 dark:text-slate-300">
                      Distributor Email
                    </label>
                    <div className="flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 transition-all focus-within:border-[#004AC6] dark:focus-within:border-blue-400 focus-within:bg-white dark:focus-within:bg-slate-800">
                      <Mail size={16} className="mr-3 shrink-0 text-slate-400" />
                      <input
                        type="email"
                        name="email"
                        placeholder="distributor@ilumaa.com"
                        value={formData.email}
                        onChange={handleChange}
                        className="w-full bg-transparent text-sm font-medium text-slate-800 dark:text-white outline-none placeholder:text-slate-400"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block px-1 text-xs font-bold text-slate-700 dark:text-slate-300">
                      Password
                    </label>
                    <div className="flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 transition-all focus-within:border-[#004AC6] dark:focus-within:border-blue-400 focus-within:bg-white dark:focus-within:bg-slate-800">
                      <Lock size={16} className="mr-3 shrink-0 text-slate-400" />
                      <input
                        type={showPassword ? "text" : "password"}
                        name="password"
                        placeholder="••••••••••••"
                        value={formData.password}
                        onChange={handleChange}
                        className="w-full bg-transparent text-sm font-medium text-slate-800 dark:text-white outline-none placeholder:text-slate-400"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="ml-2 text-slate-400 hover:text-slate-600 cursor-pointer"
                        tabIndex={-1}
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="rounded border-slate-300 accent-[#004AC6] h-4 w-4"
                      />
                      <span className="font-medium text-slate-600 dark:text-slate-400">
                        Keep me signed in
                      </span>
                    </label>
                  </div>

                  {(validationError || error) && (
                    <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-3 text-xs font-semibold text-rose-600 dark:text-rose-400">
                      {validationError || error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full mt-2 flex items-center justify-center gap-2 rounded-xl bg-[#004AC6] hover:bg-blue-700 text-white font-bold text-sm py-3 px-4 shadow-lg shadow-blue-600/20 transition-all disabled:opacity-60 cursor-pointer"
                  >
                    {loading ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        <span>Verifying Credentials...</span>
                      </>
                    ) : (
                      <>
                        <span>Sign In to Portal</span>
                        <ArrowRight size={16} />
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleDemoAccess}
                    className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs py-2.5 px-4 transition cursor-pointer"
                  >
                    <Sparkles size={14} className="text-[#004AC6]" />
                    <span>Instant Demo Preview (No Backend Required)</span>
                  </button>

                  <div className="pt-2 text-center border-t border-slate-100 dark:border-slate-800">
                    <Link
                      to="/join"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#004AC6] dark:text-blue-400 hover:underline"
                    >
                      <span>New Partner? Join Distributor Network (Referral / Direct KYC)</span>
                      <ArrowRight size={13} />
                    </Link>
                  </div>
                </form>
              </div>
            </div>

            <div className="order-2 hidden lg:flex lg:col-span-7 flex-col justify-between rounded-3xl bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 p-8 xl:p-10 text-white shadow-2xl relative overflow-hidden border border-slate-800">
              <img
                src={impowerImg}
                alt="Empower Entrepreneur"
                className="h-full w-full object-contain rounded-2xl"
              />
            </div>
          </div>
        </div>

        <footer className="pt-4 text-center text-xs text-slate-500 dark:text-slate-400 border-t border-slate-200/70 dark:border-slate-800">
          <span>&copy; Powered by ILUMAA Studio. All rights reserved.</span>
        </footer>
      </div>
    </div>
  );
}
