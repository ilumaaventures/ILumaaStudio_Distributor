import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { NotificationItem } from "../types/distributor";

interface NotificationState {
  notifications: NotificationItem[];
  isMuted: boolean;
  addNotification: (
    notif: Omit<NotificationItem, "id" | "createdAt" | "read">,
  ) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  removeNotification: (id: string) => void;
  clearAll: () => void;
  toggleMute: () => void;
}

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "notif-1",
    title: "New Wholesale Dispatch #ORD-9482",
    message: "Apex Wellness Mart placed a bulk order of 95 units (₹74,200).",
    type: "order",
    createdAt: "12 mins ago",
    read: false,
    link: "/orders",
  },
  {
    id: "notif-2",
    title: "Critical Low Stock Alert",
    message: "Ilumaa Glow Radiance Serum 50ml is down to 18 units (min 50).",
    type: "inventory",
    createdAt: "45 mins ago",
    read: false,
    link: "/inventory",
  },
  {
    id: "notif-3",
    title: "Network Bonus Credited",
    message: "₹12,450 Level-2 Commission settled into your Distributor Wallet.",
    type: "wallet",
    createdAt: "2 hours ago",
    read: false,
    link: "/wallet",
  },
  {
    id: "notif-4",
    title: "Linehaul Shipment Delivered",
    message: "Waybill ECOM-9102834 delivered to Mumbai Central Hub.",
    type: "shipment",
    createdAt: "Yesterday",
    read: true,
    link: "/shipments",
  },
];

export const useNotificationStore = create<NotificationState>()(
  persist(
    (set) => ({
      notifications: INITIAL_NOTIFICATIONS,
      isMuted: false,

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

      markAsRead: (id) =>
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.id === id ? { ...n, read: true } : n,
          ),
        })),

      markAllAsRead: () =>
        set((state) => ({
          notifications: state.notifications.map((n) => ({ ...n, read: true })),
        })),

      removeNotification: (id) =>
        set((state) => ({
          notifications: state.notifications.filter((n) => n.id !== id),
        })),

      clearAll: () => set({ notifications: [] }),
      toggleMute: () => set((state) => ({ isMuted: !state.isMuted })),
    }),
    {
      name: "ilumaa_distributor_notifications",
    },
  ),
);
