import {
  LayoutDashboard,
  Network,
  ShoppingCart,
  Boxes,
  Lock,
  Wallet,
  TrendingUp,
  Trophy,
  FileBarChart,
  Receipt,
  Settings,
  Trash2,
  UserRound,
  type LucideIcon,
} from "lucide-react";

export interface NavItemConfig {
  label: string;
  to: string;
  icon: LucideIcon;
  badge?: string;
  description?: string;
  keywords?: string[];
}

export interface NavGroupConfig {
  title: string;
  items: NavItemConfig[];
}

export const DISTRIBUTOR_NAV_GROUPS: NavGroupConfig[] = [
  {
    title: "WORKSPACE",
    items: [
      {
        label: "Dashboard",
        to: "/dashboard",
        icon: LayoutDashboard,
        description: "Executive KPIs, fulfillment velocity & alerts",
        keywords: ["overview", "home", "kpi", "analytics"],
      },
    ],
  },
  {
    title: "MY NETWORK",
    items: [
      {
        label: "Network Tree",
        to: "/network-tree",
        icon: Network,
        description: "Multi-level genealogy & downline hierarchy",
        keywords: ["mlm", "genealogy", "tree", "downline", "legs"],
      },
    ],
  },
  {
    title: "COMMERCE",
    items: [
      {
        label: "Lock Inventory",
        to: "/lock-inventory",
        icon: Lock,
        description: "Distributor-isolated locked stock, resell pricing & order conversion",
        keywords: ["lock", "hold", "reserved", "allocation", "inventory", "stock"],
      },
      {
        label: "Browse Products",
        to: "/products",
        icon: Boxes,
        description: "Catalog products for recommendation & stock locking",
        keywords: ["products", "catalog", "recommend", "lock stock"],
      },
      {
        label: "Orders & Sales",
        to: "/orders",
        icon: ShoppingCart,
        description: "Wholesale retailer dispatches & invoices",
        keywords: ["sales", "b2b", "dispatch", "invoice"],
      },
    ],
  },
  {
    title: "FINANCE",
    items: [
      {
        label: "Wallet & Earnings",
        to: "/wallet",
        icon: Wallet,
        description: "Available balance, commission split & payouts",
        keywords: ["balance", "withdraw", "bank", "commission"],
      },
      {
        label: "Transactions",
        to: "/transactions",
        icon: Receipt,
        description: "Full credit/debit ledger & settlement history",
        keywords: ["ledger", "history", "credits", "debits"],
      },
      {
        label: "Statements",
        to: "/statements",
        icon: FileBarChart,
        description: "Monthly payout statements, TDS & GST summaries",
        keywords: ["gst", "tds", "tax", "monthly"],
      },
    ],
  },
  {
    title: "GROWTH & PERFORMANCE",
    items: [
      {
        label: "MLM Performance",
        to: "/mlm-performance",
        icon: TrendingUp,
        description: "PV/GV velocity, leg balance & conversion funnel",
        keywords: ["pv", "gv", "volume", "growth"],
      },
      {
        label: "Ranks & Rewards",
        to: "/ranks-rewards",
        icon: Trophy,
        description: "Tier progression, milestones & bonus unlocks",
        keywords: ["tier", "bonus", "badges", "incentives"],
      },
      {
        label: "Reports",
        to: "/reports",
        icon: FileBarChart,
        description: "Operational exports, stock & payout reports",
        keywords: ["csv", "export", "audit", "analytics"],
      },
    ],
  },
  {
    title: "SYSTEM MANAGEMENT",
    items: [
      {
        label: "Settings",
        to: "/settings",
        icon: Settings,
        description: "Warehouse preferences, alerts & operational rules",
        keywords: ["config", "preferences", "alerts", "gstin"],
      },
      {
        label: "Recycle Bin",
        to: "/recycle-bin",
        icon: Trash2,
        description: "Restore or permanently purge archived records",
        keywords: ["trash", "restore", "deleted", "archive"],
      },
    ],
  },
];

export const EXTRA_SEARCHABLE_ROUTES: NavItemConfig[] = [
  {
    label: "My Profile & Warehouse",
    to: "/profile",
    icon: UserRound,
    description: "Manage distributor profile, GSTIN & security",
    keywords: ["account", "kyc", "password", "warehouse"],
  },
];

export const ALL_COMMAND_ROUTES: NavItemConfig[] = [
  ...DISTRIBUTOR_NAV_GROUPS.flatMap((g) => g.items),
  ...EXTRA_SEARCHABLE_ROUTES,
];
