import baseApi from "./baseApi";
import type { LoginCredentials, LoginResponse } from "../types/auth";

export const loginService = async (credentials: LoginCredentials): Promise<LoginResponse> => {
  const response = await baseApi.post<LoginResponse>("/auth/login", credentials);
  return response.data;
};

export const getProfile = async () => {
  const response = await baseApi.get("/auth/profile");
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
