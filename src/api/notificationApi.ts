import baseApi from "./baseApi";

export interface BackendNotification {
  _id: string;
  title: string;
  message: string;
  type: string;
  priority?: "low" | "normal" | "high" | "urgent";
  isRead: boolean;
  actionUrl?: string | null;
  createdAt: string;
  metadata?: {
    category?: string;
    step?: string;
    actionLabel?: string;
    [key: string]: unknown;
  };
}

export interface MyNotificationsResponse {
  success: boolean;
  total: number;
  page: number;
  pages: number;
  unreadCount: number;
  notifications: BackendNotification[];
}

export const getMyNotifications = async (
  params: Record<string, string | number | boolean> = {},
): Promise<MyNotificationsResponse> => {
  const query = new URLSearchParams(
    Object.entries(params).map(([k, v]) => [k, String(v)]),
  ).toString();
  const response = await baseApi.get<MyNotificationsResponse>(
    `/notifications/my${query ? `?${query}` : ""}`,
  );
  return response.data;
};

export const markNotificationAsRead = async (id: string) => {
  const response = await baseApi.patch(`/notifications/${id}/read`);
  return response.data;
};

export const markAllNotificationsAsRead = async () => {
  const response = await baseApi.patch("/notifications/read-all");
  return response.data;
};

export const deleteNotification = async (id: string) => {
  const response = await baseApi.delete(`/notifications/${id}`);
  return response.data;
};
