import baseApi from "./baseApi";
import type { LoginCredentials, LoginResponse } from "../types/auth";

export const loginService = async (credentials: LoginCredentials): Promise<LoginResponse> => {
  const response = await baseApi.post<LoginResponse>("/auth/login", {
    ...credentials,
    role: "distributor",
  });
  return response.data;
};

export const verifyReferralService = async (code: string) => {
  const response = await baseApi.get(`/distributors/verify-referral/${encodeURIComponent(code)}`);
  return response.data;
};

export const checkTerritoryAvailabilityService = async (
  pincode: string,
  tier: string,
) => {
  const response = await baseApi.post("/distributors/check-availability", {
    pincode,
    tier,
  });
  return response.data;
};

export const registerDistributorService = async (payload: FormData | Record<string, unknown>) => {
  const response = await baseApi.post("/distributors/register", payload);
  return response.data;
};

export const getMyDistributorProfileService = async () => {
  const response = await baseApi.get("/distributors/me");
  return response.data;
};

export const submitMyDistributorKycService = async (
  payload: FormData | Record<string, unknown>,
) => {
  const response = await baseApi.put("/distributors/me/kyc", payload);
  return response.data;
};

export const getProfile = async () => {
  const response = await baseApi.get("/auth/profile");
  return response.data;
};

export const updateProfile = async (
  payload: FormData | Record<string, unknown>,
) => {
  const response = await baseApi.put("/users/profile", payload);
  return response.data;
};

export const getMe = async () => {
  const response = await baseApi.get("/auth/getme");
  return response.data;
};

export const logoutService = async () => {
  try {
    const response = await baseApi.post("/auth/logout");
    return response.data;
  } catch {
    return { success: true };
  }
};

export const forgotPassword = async (email: string) => {
  const response = await baseApi.post("/auth/forgot-password", { email });
  return response.data;
};

export const sendOTP = async (
  name: string,
  email: string,
  purpose = "registration",
) => {
  const response = await baseApi.post("/auth/send-otp", {
    name,
    email,
    purpose,
  });
  return response.data;
};

export const verifyOTP = async (email: string, otp: string) => {
  const response = await baseApi.post("/auth/verify-otp", { email, otp });
  return response.data;
};

export const resetPassword = async (resetToken: string, newPassword: string) => {
  const response = await baseApi.post("/auth/reset-password", {
    resetToken,
    newPassword,
  });
  return response.data;
};
