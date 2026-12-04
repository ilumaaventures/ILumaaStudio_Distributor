import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { DistributorSettingsState } from "../types/distributor";

interface WorkspaceState {
  activeWarehouse: string;
  settings: DistributorSettingsState;
  setActiveWarehouse: (warehouse: string) => void;
  updateSettings: (partial: Partial<DistributorSettingsState>) => void;
  resetSettings: () => void;
}

const DEFAULT_SETTINGS: DistributorSettingsState = {
  warehouseName: "ILumaa Central Distribution Hub",
  warehouseCode: "HUB-DEL-01",
  gstin: "07AAACI1122D1Z8",
  supportEmail: "dispatch@ilumaa.com",
  dispatchCutoffTime: "17:30",
  lowStockAlertThreshold: 50,
  autoConfirmPrepaidOrders: true,
  emailNotifications: true,
  smsAlerts: true,
  soundAlerts: true,
  compactTables: false,
};

export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set) => ({
      activeWarehouse: "All Warehouses",
      settings: DEFAULT_SETTINGS,

      setActiveWarehouse: (warehouse) => set({ activeWarehouse: warehouse }),
      updateSettings: (partial) =>
        set((state) => ({
          settings: { ...state.settings, ...partial },
        })),
      resetSettings: () => set({ settings: DEFAULT_SETTINGS }),
    }),
    {
      name: "ilumaa_distributor_workspace",
    },
  ),
);
