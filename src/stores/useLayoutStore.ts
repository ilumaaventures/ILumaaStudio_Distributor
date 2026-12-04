import { create } from "zustand";
import { persist } from "zustand/middleware";

interface LayoutState {
  isCollapsed: boolean;
  mobileOpen: boolean;
  expandedGroups: string[];
  commandPaletteOpen: boolean;
  supportModalOpen: boolean;
  globalSearch: string;
  setCollapsed: (val: boolean) => void;
  toggleCollapsed: () => void;
  setMobileOpen: (val: boolean) => void;
  toggleGroup: (groupTitle: string) => void;
  expandGroup: (groupTitle: string) => void;
  setCommandPaletteOpen: (val: boolean) => void;
  setSupportModalOpen: (val: boolean) => void;
  setGlobalSearch: (val: string) => void;
}

const DEFAULT_EXPANDED = [
  "WORKSPACE",
  "MY NETWORK",
  "COMMERCE",
  "FINANCE",
  "GROWTH & PERFORMANCE",
  "SYSTEM MANAGEMENT",
];

export const useLayoutStore = create<LayoutState>()(
  persist(
    (set) => ({
      isCollapsed: false,
      mobileOpen: false,
      expandedGroups: DEFAULT_EXPANDED,
      commandPaletteOpen: false,
      supportModalOpen: false,
      globalSearch: "",

      setCollapsed: (val) => set({ isCollapsed: val }),
      toggleCollapsed: () => set((s) => ({ isCollapsed: !s.isCollapsed })),
      setMobileOpen: (val) => set({ mobileOpen: val }),
      toggleGroup: (groupTitle) =>
        set((s) => ({
          expandedGroups: s.expandedGroups.includes(groupTitle)
            ? s.expandedGroups.filter((item) => item !== groupTitle)
            : [...s.expandedGroups, groupTitle],
        })),
      expandGroup: (groupTitle) =>
        set((s) => ({
          expandedGroups: s.expandedGroups.includes(groupTitle)
            ? s.expandedGroups
            : [...s.expandedGroups, groupTitle],
        })),
      setCommandPaletteOpen: (val) => set({ commandPaletteOpen: val }),
      setSupportModalOpen: (val) => set({ supportModalOpen: val }),
      setGlobalSearch: (val) => set({ globalSearch: val }),
    }),
    {
      name: "ilumaa_distributor_layout",
      partialize: (state) => ({
        isCollapsed: state.isCollapsed,
        expandedGroups: state.expandedGroups,
      }),
    },
  ),
);
