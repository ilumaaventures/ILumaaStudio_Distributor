import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAppSelector } from "../redux/store";

export default function ProtectedRoute() {
  const location = useLocation();
  const { isAuthenticated, loading, user } = useAppSelector((state) => state.auth);

  if (loading) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100">
        <Loader2 className="w-10 h-10 text-teal-600 animate-spin mb-3" />
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
          Verifying distributor session...
        </p>
      </div>
    );
  }

  const isDistributorRole = String(user?.role || "").toLowerCase() === "distributor";
  const isUserActive =
    user?.isActive !== false &&
    (!user?.accountStatus || String(user.accountStatus).toLowerCase() === "active") &&
    (!user?.status || String(user.status).toLowerCase() === "active");

  if (!isAuthenticated || !user || !isDistributorRole || !isUserActive) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}
