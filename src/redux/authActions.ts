import type { AppDispatch } from "./store";
import {
  loginStart,
  loginSuccess,
  loginFailure,
  logout,
} from "./authReducer";
import { loginService, getProfile, logoutService } from "../api/authApi";
import { DEMO_TOKEN, extractApiError } from "../api/baseApi";
import type { LoginCredentials, UserProfile } from "../types/auth";

export const DEMO_DISTRIBUTOR_USER: UserProfile = {
  id: "dist-demo-001",
  name: "Aarav Mehta",
  email: "distributor@ilumaa.com",
  phone: "+91 98765 43210",
  role: "distributor",
  distributorId: "DIST-001",
  referralCode: "ILM-AARAV-001",
  rank: "Platinum Master",
  status: "active",
  kycStatus: "verified",
  distributorProfile: {
    warehouseName: "ILumaa Central Distribution Hub",
    warehouseCode: "HUB-DEL-01",
    warehouseLocation: "Plot 45, Okhla Industrial Area Phase III, New Delhi - 110020",
    gstin: "07AAACI1122D1Z8",
    contactNumber: "+91 98765 43210",
    city: "New Delhi",
    state: "Delhi",
    pincode: "110020",
    region: "North India Hub",
    tier: "Platinum Master",
  },
  businessProfile: {
    legal_business_name: "ILumaa Logistics & Retail Private Limited",
    trade_name: "ILumaa Central Distribution Hub",
    businessName: "ILumaa Central Distribution Hub",
    email: "distributor@ilumaa.com",
    phone: "+91 98765 43210",
    kycStatus: "verified",
  },
};

const extractPermissionNames = (arr: unknown[] | undefined): string[] => {
  if (!Array.isArray(arr)) return [];
  return arr
    .map((p) => {
      if (typeof p === "object" && p !== null) {
        const item = p as { name?: string; key?: string; _id?: string };
        return item.name || item.key || item._id || "";
      }
      return typeof p === "string" ? p : "";
    })
    .filter(Boolean);
};

export const loadUser = () => async (dispatch: AppDispatch) => {
  const token = localStorage.getItem("token");
  if (!token || token === "null" || token === "undefined") {
    dispatch(logout());
    return null;
  }

  if (token === DEMO_TOKEN) {
    dispatch(
      loginSuccess({
        user: DEMO_DISTRIBUTOR_USER,
        token: DEMO_TOKEN,
        permissions: ["manage_orders", "manage_inventory", "manage_shipments", "manage_wallet"],
      }),
    );
    return DEMO_DISTRIBUTOR_USER;
  }

  try {
    dispatch(loginStart());
    const profileResponse = await getProfile();
    const user: UserProfile = profileResponse?.data || profileResponse || {};

    const permissions = Array.from(
      new Set([
        ...extractPermissionNames(user.permissions),
        ...extractPermissionNames(user.specialPermissions),
      ]),
    );

    dispatch(
      loginSuccess({
        user,
        token,
        permissions,
      }),
    );
    return user;
  } catch (error: unknown) {
    localStorage.removeItem("token");
    dispatch(loginFailure(extractApiError(error, "Session expired")));
    dispatch(logout());
    return null;
  }
};

export const loginUser = (credentials: LoginCredentials) => async (dispatch: AppDispatch) => {
  try {
    dispatch(loginStart());
    const response = await loginService(credentials);
    const token = response.token;
    const user = (response.user || response) as UserProfile;

    localStorage.setItem("token", token);

    const permissions = Array.from(
      new Set([
        ...extractPermissionNames(response.permissions),
        ...extractPermissionNames(response.specialPermissions),
        ...extractPermissionNames(user.permissions),
      ]),
    );

    dispatch(
      loginSuccess({
        user,
        token,
        permissions,
      }),
    );

    return response;
  } catch (error: unknown) {
    const errorMsg = extractApiError(error, "Invalid login credentials");
    dispatch(loginFailure(errorMsg));
    throw error;
  }
};

export const loginDemoDistributor = () => (dispatch: AppDispatch) => {
  localStorage.setItem("token", DEMO_TOKEN);
  dispatch(
    loginSuccess({
      user: DEMO_DISTRIBUTOR_USER,
      token: DEMO_TOKEN,
      permissions: ["manage_orders", "manage_inventory", "manage_shipments", "manage_wallet"],
    }),
  );
  return DEMO_DISTRIBUTOR_USER;
};

export const logoutUser = () => async (dispatch: AppDispatch) => {
  const token = localStorage.getItem("token");
  try {
    if (token !== DEMO_TOKEN) {
      await logoutService();
    }
  } catch {
    // ignore
  } finally {
    localStorage.removeItem("token");
    dispatch(logout());
  }
};
