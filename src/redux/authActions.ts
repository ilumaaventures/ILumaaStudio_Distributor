import type { AppDispatch } from "./store";
import {
  loginStart,
  loginSuccess,
  loginFailure,
  logout,
} from "./authReducer";
import { loginService, getProfile, logoutService } from "../api/authApi";
import { extractApiError } from "../api/baseApi";
import type { LoginCredentials, UserProfile } from "../types/auth";

const isValidActiveDistributor = (user: UserProfile | null | undefined): boolean => {
  if (!user) return false;
  const roleOk = String(user.role || "").toLowerCase() === "distributor";
  const accountActive =
    user.isActive !== false &&
    (!user.accountStatus || String(user.accountStatus).toLowerCase() === "active") &&
    (!user.status || String(user.status).toLowerCase() === "active");
  return roleOk && accountActive;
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

  try {
    dispatch(loginStart());
    const profileResponse = await getProfile();
    const user: UserProfile = profileResponse?.data || profileResponse || {};

    if (!isValidActiveDistributor(user)) {
      localStorage.removeItem("token");
      dispatch(
        loginFailure(
          "Access restricted to active approved Distributor accounts only.",
        ),
      );
      dispatch(logout());
      return null;
    }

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

    if (!isValidActiveDistributor(user)) {
      localStorage.removeItem("token");
      const denyMsg =
        String(user.role || "").toLowerCase() !== "distributor"
          ? "Access denied. Only active Distributor accounts can sign in here."
          : "Your distributor account is inactive or awaiting SuperAdmin KYC approval.";
      dispatch(loginFailure(denyMsg));
      throw new Error(denyMsg);
    }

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

export const hydrateDistributorSession =
  (token: string, user: UserProfile) => (dispatch: AppDispatch) => {
    if (!token || !isValidActiveDistributor(user)) return null;
    localStorage.setItem("token", token);
    dispatch(
      loginSuccess({
        user,
        token,
        permissions: extractPermissionNames(user.permissions),
      }),
    );
    return user;
  };

export const logoutUser = () => async (dispatch: AppDispatch) => {
  try {
    await logoutService();
  } catch {
    // ignore
  } finally {
    localStorage.removeItem("token");
    dispatch(logout());
  }
};
