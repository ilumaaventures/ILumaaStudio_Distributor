import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { AuthState, UserProfile } from "../types/auth";

const savedToken =
  typeof window !== "undefined" ? localStorage.getItem("token") : null;
const isValidToken =
  savedToken && savedToken !== "null" && savedToken !== "undefined";

const initialState: AuthState = {
  user: null,
  token: isValidToken ? savedToken : null,
  loading: !!isValidToken, // Start loading if token exists so user data can be restored
  error: null,
  isAuthenticated: !!isValidToken,
  permissions: [],
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    loginStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    loginSuccess: (
      state,
      action: PayloadAction<{
        user: UserProfile;
        token: string;
        permissions?: string[];
      }>,
    ) => {
      state.loading = false;
      state.user = action.payload.user;
      state.token = action.payload.token;
      state.isAuthenticated = true;
      state.error = null;
      state.permissions = action.payload.permissions || [];
    },
    loginFailure: (state, action: PayloadAction<string>) => {
      state.loading = false;
      state.error = action.payload;
    },
    setUser: (state, action: PayloadAction<UserProfile>) => {
      state.user = action.payload;
      state.loading = false;
    },
    updateUserProfile: (state, action: PayloadAction<Partial<UserProfile>>) => {
      if (state.user) {
        state.user = {
          ...state.user,
          ...action.payload,
          distributorProfile: {
            ...state.user.distributorProfile,
            ...action.payload.distributorProfile,
          },
          businessProfile: {
            ...state.user.businessProfile,
            ...action.payload.businessProfile,
          },
        };
      }
    },
    clearError: (state) => {
      state.error = null;
    },
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.isAuthenticated = false;
      state.loading = false;
      state.error = null;
      state.permissions = [];
    },
  },
});

export const {
  loginStart,
  loginSuccess,
  loginFailure,
  setUser,
  updateUserProfile,
  clearError,
  logout,
} = authSlice.actions;

export default authSlice.reducer;
