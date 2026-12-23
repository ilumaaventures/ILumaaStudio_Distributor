import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { NotificationItem } from "../types/distributor";
import {
  getMyNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  type BackendNotification,
} from "../api/notificationApi";

interface NotificationState {
  notifications: NotificationItem[];
  isMuted: boolean;
  loading: boolean;
  lastFetchedUserId: string | null;
  fetchNotifications: (userId?: string) => Promise<void>;
  addNotification: (
    notif: Omit<NotificationItem, "id" | "createdAt" | "read">,
  ) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  removeNotification: (id: string) => void;
  clearAll: () => void;
  resetNotifications: () => void;
  toggleMute: () => void;
}

const VALID_TYPES = new Set<NotificationItem["type"]>([
  "order",
  "inventory",
  "shipment",
  "wallet",
  "network",
  "system",
  "onboarding",
  "kyc",
  "reminder",
  "alert",
  "payment",
  "support",
]);

function formatRelativeTime(dateInput?: string): string {
  if (!dateInput) return "Just now";
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return dateInput;

  const diffMs = Date.now() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min${diffMin === 1 ? "" : "s"} ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} hour${diffHr === 1 ? "" : "s"} ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays} days ago`;

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
  });
}

function mapBackendNotification(n: BackendNotification): NotificationItem {
  const normalizedType = VALID_TYPES.has(n.type as NotificationItem["type"])
    ? (n.type as NotificationItem["type"])
    : "system";

  return {
    id: n._id,
    title: n.title,
    message: n.message,
    type: normalizedType,
    createdAt: formatRelativeTime(n.createdAt),
    read: Boolean(n.isRead),
    link: n.actionUrl || undefined,
    actionLabel:
      typeof n.metadata?.actionLabel === "string"
        ? n.metadata.actionLabel
        : undefined,
    priority: n.priority,
  };
}

const isMongoId = (id: string) => /^[a-f0-9]{24}$/i.test(id);

export const useNotificationStore = create<NotificationState>()(
  persist(
    (set) => ({
      notifications: [],
      isMuted: false,
      loading: false,
      lastFetchedUserId: null,

      fetchNotifications: async (userId) => {
        const token = localStorage.getItem("token");
        if (!token || token === "undefined" || token === "null") return;

        set({ loading: true });
        try {
          const res = await getMyNotifications({ limit: 30 });
          const mapped = Array.isArray(res?.notifications)
            ? res.notifications.map(mapBackendNotification)
            : [];

          set({
            notifications: mapped,
            loading: false,
            lastFetchedUserId: userId || null,
          });
        } catch {
          set({ loading: false });
        }
      },

      addNotification: (notif) =>
        set((state) => ({
          notifications: [
            {
              ...notif,
              id: `notif-${Date.now()}`,
              createdAt: "Just now",
              read: false,
            },
            ...state.notifications,
          ],
        })),

      markAsRead: (id) => {
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.id === id ? { ...n, read: true } : n,
          ),
        }));
        if (isMongoId(id)) {
          markNotificationAsRead(id).catch(() => {});
        }
      },

      markAllAsRead: () => {
        set((state) => ({
          notifications: state.notifications.map((n) => ({ ...n, read: true })),
        }));
        markAllNotificationsAsRead().catch(() => {});
      },

      removeNotification: (id) => {
        set((state) => ({
          notifications: state.notifications.filter((n) => n.id !== id),
        }));
        if (isMongoId(id)) {
          deleteNotification(id).catch(() => {});
        }
      },

      clearAll: () => set({ notifications: [] }),
      resetNotifications: () =>
        set({ notifications: [], lastFetchedUserId: null }),
      toggleMute: () => set((state) => ({ isMuted: !state.isMuted })),
    }),
    {
      name: "ilumaa_distributor_notifications",
      partialize: (state) => ({
        notifications: state.notifications,
        isMuted: state.isMuted,
        lastFetchedUserId: state.lastFetchedUserId,
      }),
    },
  ),
);
