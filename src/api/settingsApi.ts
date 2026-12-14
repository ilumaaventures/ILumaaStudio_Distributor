import baseApi from "./baseApi";

export interface ActiveSession {
  id: string;
  sessionId?: string;
  device?: string;
  ip?: string;
  lastActive?: string;
  isCurrent?: boolean;
}

export interface SecuritySettingsData {
  twoFactorEnabled: boolean;
  sessionTimeout: string;
  singleSessionOnly: boolean;
  activeSessions: ActiveSession[];
}

export interface SecurityApiResponse {
  success: boolean;
  message?: string;
  data?: SecuritySettingsData;
}

export const getSecuritySettings = async (): Promise<SecurityApiResponse> => {
  const response = await baseApi.get<SecurityApiResponse>("/users/security");
  return response.data;
};

export const updateSecuritySettings = async (
  payload: Partial<Pick<SecuritySettingsData, "twoFactorEnabled" | "sessionTimeout" | "singleSessionOnly">>,
): Promise<SecurityApiResponse> => {
  const response = await baseApi.put<SecurityApiResponse>("/users/security", payload);
  return response.data;
};

export const revokeSession = async (
  sessionId: string,
): Promise<{ success: boolean; message?: string }> => {
  const response = await baseApi.delete<{ success: boolean; message?: string }>(
    `/users/security/sessions/${encodeURIComponent(sessionId)}`,
  );
  return response.data;
};

export const deactivateUserAccount = async (
  confirmText: string,
  reason = "",
): Promise<{ success: boolean; message?: string }> => {
  const response = await baseApi.post<{ success: boolean; message?: string }>(
    "/users/deactivate",
    { confirmText, reason },
  );
  return response.data;
};

export const changeAccountPassword = async (passwords: {
  currentPassword: string;
  newPassword: string;
}): Promise<{ success: boolean; message?: string }> => {
  const response = await baseApi.put<{ success: boolean; message?: string }>(
    "/users/change-password",
    passwords,
  );
  return response.data;
};
