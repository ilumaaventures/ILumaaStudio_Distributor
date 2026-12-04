import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";

export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
export const DEMO_TOKEN = "ilumaa_demo_distributor_token";

const baseApi = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  timeout: 12000,
  headers: {
    "Content-Type": "application/json",
  },
});

baseApi.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem("token");

    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    if (config.data instanceof FormData && config.headers) {
      delete config.headers["Content-Type"];
    }

    return config;
  },
  (error) => Promise.reject(error),
);

baseApi.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    if (error.response?.status === 401 && token !== DEMO_TOKEN) {
      if (typeof window !== "undefined") {
        const isAuthRoute = window.location.pathname.includes("/login");
        if (!isAuthRoute) {
          localStorage.removeItem("token");
          window.location.href = "/login";
        }
      }
    }
    return Promise.reject(error);
  },
);

export function extractApiError(error: unknown, fallback = "Something went wrong"): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string; error?: string } | undefined;
    return data?.message || data?.error || error.message || fallback;
  }
  if (error instanceof Error) return error.message;
  return fallback;
}

export default baseApi;
