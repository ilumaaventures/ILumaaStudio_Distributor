import { Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "./ProctedRoutes";

import DashboardLayout from "../layouts/DashboardLayout";
import Login from "../pages/Auth/Login";
import JoinDistributor from "../pages/Auth/JoinDistributor";
import ForgotPassword from "../pages/Auth/ForgotPassword";
import ManageDashboard from "../pages/Dashboard/ManageDashboard";
import NetworkTree from "../pages/Network/NetworkTree";
import Referrals from "../pages/Network/Referrals";
import ManageOrders from "../pages/Orders/ManageOrders";
import LockInventoryPage from "../pages/Inventory/LockInventoryPage";
import ProductInventoryDetails from "../pages/Inventory/ProductInventoryDetails";
import BrowseProducts from "../pages/Inventory/BrowseProduct";
import WalletEarnings from "../pages/Finance/WalletEarnings";
import Transactions from "../pages/Finance/Transactions";
import Statements from "../pages/Finance/Statements";
import MlmPerformance from "../pages/Growth/MlmPerformance";
import RanksRewards from "../pages/Growth/RanksRewards";
import Reports from "../pages/Growth/Reports";
import Settings from "../pages/System/Settings";
import RecycleBin from "../pages/System/RecycleBin";
import Profile from "../pages/Profile/Profile";
import KycVerification from "../pages/Kyc/KycVerification";
import SupportTicketPage from "../pages/Support/SupportTicketPage";

export default function AppRoute() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/join" element={<JoinDistributor />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />

      {/* Protected Distributor Routes */}
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<ManageDashboard />} />

          {/* My Network */}
          <Route path="/network-tree" element={<NetworkTree />} />
          <Route path="/referrals" element={<Referrals />} />

          {/* Commerce */}
          <Route path="/orders" element={<ManageOrders />} />
          <Route path="/inventory" element={<Navigate to="/lock-inventory" replace />} />
          <Route path="/lock-inventory" element={<LockInventoryPage />} />
          <Route path="/lock-inventory/:id" element={<ProductInventoryDetails />} />
          <Route path="/inventory/:id" element={<ProductInventoryDetails />} />
          <Route path="/products" element={<BrowseProducts />} />

          {/* Finance */}
          <Route path="/wallet" element={<WalletEarnings />} />
          <Route path="/transactions" element={<Transactions />} />
          <Route path="/statements" element={<Statements />} />

          {/* Growth & Performance */}
          <Route path="/mlm-performance" element={<MlmPerformance />} />
          <Route path="/ranks-rewards" element={<RanksRewards />} />
          <Route path="/reports" element={<Reports />} />

          {/* System Management & Profile */}
          <Route path="/kyc" element={<KycVerification />} />
          <Route path="/support" element={<SupportTicketPage />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/recycle-bin" element={<RecycleBin />} />
          <Route path="/profile" element={<Profile />} />
        </Route>
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
