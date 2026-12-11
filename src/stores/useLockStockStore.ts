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
  minQty?: number;
  maxQty?: number;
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
        const minAllowed = Math.max(1, item.minQty || 1);
        const safeAdd = Math.max(minAllowed, Math.floor(qty));
        const existing = get().items.find((i) => i.productId === item.productId);
        const stockCap = item.availableStock > 0 ? item.availableStock : safeAdd;
        const maxAllowed = item.maxQty && item.maxQty > 0 ? Math.min(stockCap, item.maxQty) : stockCap;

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
            const stockCap = i.availableStock > 0 ? i.availableStock : cleanQty;
            const maxAllowed = i.maxQty && i.maxQty > 0 ? Math.min(stockCap, i.maxQty) : stockCap;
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
