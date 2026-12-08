import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface LockedStockItem {
  productId: string;
  name: string;
  sku: string;
  image: string;
  category: string;
  vendor: string;
  unitPrice: number;
  compareAtPrice?: number;
  availableStock: number;
  lockedQty: number;
  lockedAt: string;
}

interface LockStockState {
  items: LockedStockItem[];
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  toggleDrawer: () => void;
  lockStockItem: (
    item: Omit<LockedStockItem, "lockedQty" | "lockedAt">,
    qty?: number,
  ) => { added: boolean; capped: boolean; newQty: number };
  updateLockedQty: (productId: string, qty: number) => void;
  removeLockedItem: (productId: string) => void;
  clearLockedStock: () => void;
}

export const useLockStockStore = create<LockStockState>()(
  persist(
    (set, get) => ({
      items: [],
      drawerOpen: false,

      setDrawerOpen: (open) => set({ drawerOpen: open }),
      toggleDrawer: () => set((s) => ({ drawerOpen: !s.drawerOpen })),

      lockStockItem: (item, qty = 1) => {
        const safeAdd = Math.max(1, Math.floor(qty));
        const existing = get().items.find((i) => i.productId === item.productId);
        const maxAllowed = item.availableStock > 0 ? item.availableStock : safeAdd;

        if (existing) {
          const desired = existing.lockedQty + safeAdd;
          const clamped = Math.min(desired, maxAllowed);
          const capped = desired > maxAllowed;
          set({
            items: get().items.map((i) =>
              i.productId === item.productId
                ? {
                    ...i,
                    ...item,
                    lockedQty: clamped,
                  }
                : i,
            ),
          });
          return { added: false, capped, newQty: clamped };
        }

        const initialQty = Math.min(safeAdd, maxAllowed);
        const newEntry: LockedStockItem = {
          ...item,
          lockedQty: initialQty,
          lockedAt: new Date().toISOString(),
        };
        set({ items: [newEntry, ...get().items] });
        return {
          added: true,
          capped: safeAdd > maxAllowed,
          newQty: initialQty,
        };
      },

      updateLockedQty: (productId, qty) => {
        const cleanQty = Math.floor(qty);
        if (cleanQty <= 0) {
          set({
            items: get().items.filter((i) => i.productId !== productId),
          });
          return;
        }
        set({
          items: get().items.map((i) => {
            if (i.productId !== productId) return i;
            const maxAllowed = i.availableStock > 0 ? i.availableStock : cleanQty;
            return { ...i, lockedQty: Math.min(cleanQty, maxAllowed) };
          }),
        });
      },

      removeLockedItem: (productId) =>
        set({
          items: get().items.filter((i) => i.productId !== productId),
        }),

      clearLockedStock: () => set({ items: [], drawerOpen: false }),
    }),
    {
      name: "ilumaa_distributor_lock_stock",
      partialize: (state) => ({
        items: state.items,
      }),
    },
  ),
);
