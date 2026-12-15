import baseApi from "./baseApi";
import { computeDashboardSummary, readDistributorDb, writeDistributorDb } from "./distributorDb";
import type {
  DashboardSummary,
  DistributorOrder,
  InventoryItem,
  LockInventoryListResponse,
  LockInventoryRecord,
  MlmPerformanceData,
  MlmSummaryData,
  NetworkNode,
  OrderStatus,
  ProductRecommendationTracking,
  RankTier,
  RecommendationsTrackingResponse,
  ReferralDashboardData,
  ReferralRecord,
  Shipment,
  ShipmentStatus,
  StatementRecord,
  SupportTicketPayload,
  SupportTicketRecord,
  TeamMember,
  WalletSummary,
  WalletTransaction,
} from "../types/distributor";
import type {
  AddNetworkPartnerFormValues,
  AddSkuFormValues,
  CreateOrderFormValues,
  CreateShipmentFormValues,
  InviteReferralFormValues,
  PayoutRequestFormValues,
  StockAdjustmentFormValues,
} from "../schemas/distributorSchemas";
import {
  buildTeamMembersFromTree,
  recalculateNetworkTree,
} from "../utils/networkEngine";

/**
 * Helper to attempt a live Axios request and fall back cleanly to local state
 * when distributor-specific backend endpoints are not mounted yet.
 */
async function withFallback<T>(
  requestFn: () => Promise<T>,
  fallbackFn: () => T,
): Promise<T> {
  try {
    const result = await requestFn();
    return result;
  } catch {
    return fallbackFn();
  }
}

export interface DistributorDashboardOverview {
  period: "7d" | "30d" | "this_month" | "last_month";
  dateRange: { from: string; to: string };
  distributor: {
    name: string;
    distributorCode: string;
    status: "Active" | "Pending" | "Suspended";
  };
  kpis: {
    totalEarnings: number;
    earningsDelta: string;
    totalSales: number;
    salesDelta: string;
    referralSales: number;
    referralDelta: string;
    networkMembers: number;
    networkDelta: string;
    availableInventory: number;
    inventoryNote: string;
    pendingPayouts: number;
    payoutNote: string;
  };
  earningsBreakdown: {
    referralCommission: number;
    retailProfit: number;
    networkCommission: number;
    incentives: number;
  };
  chartSeries: Array<{
    label: string;
    customerSales: number;
    referralSales: number;
    stockResale: number;
    distributorEarnings: number;
  }>;
  recentOrders: Array<{
    id: string;
    product: string;
    customer: string;
    date: string;
    channel: "Referral Order" | "Distributor Stock Resale";
    amount: number;
    status: "Processing" | "Shipped" | "Delivered" | "Cancelled" | "Returned";
  }>;
  recommendations: {
    totalRecommended: number;
    totalClicks: number;
    ordersGenerated: number;
    conversionRate: number;
    items: Array<{
      id: string;
      name: string;
      image: string;
      price: number;
      clicks: number;
      orders: number;
      performance: string;
    }>;
  };
  inventory: {
    totalProducts: number;
    availableStock: number;
    reservedStock: number;
    lowStockCount: number;
    lowStockProducts: Array<{
      id: string;
      name: string;
      image: string;
      qty: number;
      status: string;
    }>;
  };
  network: {
    totalMembers: number;
    directReferrals: number;
    activeDistributors: number;
    growthPct: string;
    levels: Array<{
      level: string;
      members: number;
      active: number;
      pct: number;
    }>;
    recentJoiners: Array<{
      name: string;
      city: string;
      level: string;
      joined: string;
      status: string;
    }>;
  };
  recentTransactions: Array<{
    id: string;
    description: string;
    type:
      | "Referral Commission"
      | "Retail Profit"
      | "Network Commission"
      | "Incentives"
      | "Payouts";
    direction: "credit" | "debit";
    date: string;
    amount: number;
    status: "Credited" | "Settled" | "Processing";
  }>;
}

export const dashboardApi = {
  getOverview: async (params?: {
    period?: string;
    from?: string;
    to?: string;
  }): Promise<DistributorDashboardOverview> => {
    const res = await baseApi.get<{ data: DistributorDashboardOverview }>(
      "/distributors/dashboard",
      { params },
    );
    return res.data.data;
  },
  getSummary: async (): Promise<DashboardSummary> =>
    withFallback(
      async () => {
        const res = await baseApi.get<{ data: DashboardSummary }>("/distributor/dashboard");
        if (res.data?.data) return res.data.data;
        throw new Error("Fallback");
      },
      () => computeDashboardSummary(readDistributorDb()),
    ),
};

export const ordersApi = {
  list: async (): Promise<DistributorOrder[]> => {
    const res = await baseApi.get<{ orders?: DistributorOrder[]; data?: DistributorOrder[] }>(
      "/distributors/orders",
    );
    return res.data?.orders || res.data?.data || [];
  },

  create: async (payload: CreateOrderFormValues): Promise<DistributorOrder> => {
    const db = readDistributorDb();
    const matchedSku = db.inventory.find((i) => i.sku === payload.sku);
    const unitPrice = matchedSku?.unitPrice ?? 1000;
    const totalAmount = unitPrice * payload.quantity;
    const nextNum = 9483 + db.orders.length;

    const newOrder: DistributorOrder = {
      id: `ord-${Date.now()}`,
      orderNumber: `ORD-${nextNum}`,
      retailer: payload.retailer,
      retailerCode: `RET-${Math.floor(2000 + Math.random() * 900)}`,
      contact: payload.contact,
      email: payload.email || undefined,
      city: payload.city,
      state: payload.state,
      date: new Date().toISOString().slice(0, 16).replace("T", " "),
      itemsCount: payload.quantity,
      totalAmount,
      status: payload.paymentStatus === "Paid" ? "Processing" : "Pending",
      paymentStatus: payload.paymentStatus,
      warehouseHub: payload.warehouseHub,
      notes: payload.notes,
      items: [
        {
          sku: payload.sku,
          productName: matchedSku?.name || payload.sku,
          quantity: payload.quantity,
          unitPrice,
          total: totalAmount,
        },
      ],
    };

    try {
      await baseApi.post("/distributor/orders", newOrder);
    } catch {
      // Persist locally if backend endpoint unavailable
    }

    db.orders = [newOrder, ...db.orders];
    // Deduct reserved inventory if SKU exists
    if (matchedSku) {
      matchedSku.reserved += payload.quantity;
      matchedSku.inStock = Math.max(0, matchedSku.inStock - payload.quantity);
      matchedSku.status =
        matchedSku.inStock === 0
          ? "Out of Stock"
          : matchedSku.inStock <= matchedSku.threshold
            ? "Low Stock"
            : "In Stock";
    }
    writeDistributorDb(db);
    return newOrder;
  },

  updateStatus: async (id: string, status: OrderStatus): Promise<DistributorOrder> => {
    const db = readDistributorDb();
    try {
      await baseApi.patch(`/distributor/orders/${id}`, { status });
    } catch {
      // local fallback
    }
    const target = db.orders.find((o) => o.id === id);
    if (!target) throw new Error("Order not found");
    target.status = status;
    writeDistributorDb(db);
    return target;
  },

  moveToRecycleBin: async (id: string): Promise<void> => {
    const db = readDistributorDb();
    const target = db.orders.find((o) => o.id === id);
    if (!target) return;
    target.isDeleted = true;
    db.recycleBin = [
      {
        id: `bin-${Date.now()}`,
        entityType: "Order",
        title: `${target.orderNumber} — ${target.retailer}`,
        subtitle: `₹${target.totalAmount.toLocaleString("en-IN")} • ${target.itemsCount} Units • ${target.status}`,
        deletedAt: new Date().toISOString().slice(0, 16).replace("T", " "),
        deletedBy: "Distributor Admin",
        payload: { orderId: target.id },
      },
      ...db.recycleBin,
    ];
    writeDistributorDb(db);
  },
};

export const inventoryApi = {
  list: async (): Promise<InventoryItem[]> =>
    withFallback(
      async () => {
        const res = await baseApi.get<{ inventory?: InventoryItem[]; data?: InventoryItem[] }>(
          "/inventory",
        );
        const list = res.data?.inventory || res.data?.data;
        if (Array.isArray(list) && list.length > 0 && "sku" in list[0]) return list;
        throw new Error("Fallback");
      },
      () => readDistributorDb().inventory.filter((i) => !i.isDeleted),
    ),

  adjustStock: async (
    id: string,
    payload: StockAdjustmentFormValues,
  ): Promise<InventoryItem> => {
    const db = readDistributorDb();
    const item = db.inventory.find((i) => i.id === id);
    if (!item) throw new Error("SKU not found");

    if (payload.type === "restock") {
      item.inStock += payload.quantity;
      item.lastRestocked = new Date().toISOString().slice(0, 10);
    } else {
      item.inStock = Math.max(0, item.inStock - payload.quantity);
      if (payload.type === "transfer" && payload.targetWarehouse) {
        item.warehouse = payload.targetWarehouse;
      }
    }

    item.status =
      item.inStock === 0
        ? "Out of Stock"
        : item.inStock <= item.threshold
          ? "Low Stock"
          : "In Stock";

    try {
      await baseApi.put(`/inventory/product/${id}`, payload);
    } catch {
      // local fallback
    }

    writeDistributorDb(db);
    return item;
  },

  addSku: async (payload: AddSkuFormValues): Promise<InventoryItem> => {
    const db = readDistributorDb();
    const status =
      payload.inStock === 0
        ? "Out of Stock"
        : payload.inStock <= payload.threshold
          ? "Low Stock"
          : "In Stock";

    const newItem: InventoryItem = {
      id: `inv-${Date.now()}`,
      sku: payload.sku.toUpperCase(),
      name: payload.name,
      category: payload.category,
      warehouse: payload.warehouse,
      batchNumber: `BCH-${new Date().getFullYear()}-${Math.floor(10 + Math.random() * 89)}X`,
      inStock: payload.inStock,
      reserved: 0,
      threshold: payload.threshold,
      unitPrice: payload.unitPrice,
      mrp: payload.mrp,
      lastRestocked: new Date().toISOString().slice(0, 10),
      status,
    };

    db.inventory = [newItem, ...db.inventory];
    writeDistributorDb(db);
    return newItem;
  },

  archiveSku: async (id: string): Promise<void> => {
    const db = readDistributorDb();
    const item = db.inventory.find((i) => i.id === id);
    if (!item) return;
    item.isDeleted = true;
    db.recycleBin = [
      {
        id: `bin-${Date.now()}`,
        entityType: "Inventory SKU",
        title: `${item.sku} — ${item.name}`,
        subtitle: `${item.category} • ${item.inStock} units in stock`,
        deletedAt: new Date().toISOString().slice(0, 16).replace("T", " "),
        deletedBy: "Warehouse Ops",
        payload: { inventoryId: item.id },
      },
      ...db.recycleBin,
    ];
    writeDistributorDb(db);
  },
};

export const shipmentsApi = {
  list: async (): Promise<Shipment[]> =>
    withFallback(
      async () => {
        const res = await baseApi.get<{ shipments?: Shipment[]; data?: Shipment[] }>(
          "/distributor/shipments",
        );
        const list = res.data?.shipments || res.data?.data;
        if (Array.isArray(list)) return list;
        throw new Error("Fallback");
      },
      () => readDistributorDb().shipments,
    ),

  create: async (payload: CreateShipmentFormValues): Promise<Shipment> => {
    const db = readDistributorDb();
    const prefix = payload.carrier.slice(0, 3).toUpperCase();
    const newShipment: Shipment = {
      id: `shp-${Date.now()}`,
      trackingId: `${prefix}-${Math.floor(1000000 + Math.random() * 8999999)}`,
      orderId: payload.orderId,
      carrier: payload.carrier,
      originHub: payload.originHub,
      destination: payload.destination,
      dispatchDate: new Date().toISOString().slice(0, 16).replace("T", " "),
      expectedDate: payload.expectedDate,
      packages: payload.packages,
      weightKg: payload.weightKg,
      status: "Manifested",
      milestones: [
        {
          title: "Waybill Manifested",
          location: payload.originHub,
          timestamp: "Just now",
          completed: true,
        },
      ],
    };

    try {
      await baseApi.post("/shipments/create", newShipment);
    } catch {
      // local fallback
    }

    db.shipments = [newShipment, ...db.shipments];
    const order = db.orders.find((o) => o.orderNumber === payload.orderId || o.id === payload.orderId);
    if (order && order.status === "Pending") {
      order.status = "In Transit";
    }
    writeDistributorDb(db);
    return newShipment;
  },

  advanceStatus: async (id: string, status: ShipmentStatus): Promise<Shipment> => {
    const db = readDistributorDb();
    const shipment = db.shipments.find((s) => s.id === id);
    if (!shipment) throw new Error("Shipment not found");
    shipment.status = status;
    shipment.milestones.push({
      title: `Status updated to ${status}`,
      location: status === "Delivered" ? shipment.destination : "Regional Sort Hub",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      completed: true,
    });
    writeDistributorDb(db);
    return shipment;
  },
};

export const networkApi = {
  getTree: async (): Promise<NetworkNode> => {
    const res = await baseApi.get<{ tree?: NetworkNode; data?: NetworkNode }>(
      "/distributors/network-tree",
    );
    const liveTree = res.data?.tree || res.data?.data;
    if (liveTree && liveTree.id) {
      const sanitized: NetworkNode = {
        ...liveTree,
        sponsorId: undefined,
        sponsorName: undefined,
      };
      return recalculateNetworkTree(sanitized);
    }
    throw new Error("Network tree unavailable");
  },

  getMlmSummary: async (): Promise<MlmSummaryData> => {
    const res = await baseApi.get<MlmSummaryData>("/distributors/mlm/summary");
    return res.data;
  },

  getRecommendationsTracking: async (): Promise<RecommendationsTrackingResponse> => {
    const res = await baseApi.get<RecommendationsTrackingResponse>(
      "/distributors/recommendations",
    );
    return res.data;
  },

  recordRecommendationShare: async (
    productId: string,
  ): Promise<{ success: boolean; recommendation: ProductRecommendationTracking }> => {
    const res = await baseApi.post<{
      success: boolean;
      recommendation: ProductRecommendationTracking;
    }>("/distributors/recommendations/share", { productId });
    return res.data;
  },

  addPartnerToTree: async (
    payload: AddNetworkPartnerFormValues,
  ): Promise<NetworkNode> => {
    const res = await baseApi.post<{ tree?: NetworkNode }>(
      "/distributors/network/onboard-downline",
      {
        name: payload.name,
        email: payload.email,
        phone: payload.phone,
        city: payload.city,
        role: payload.tier,
        sponsorId: payload.sponsorId,
        personalVolume: payload.initialVolume,
      },
    );
    if (res.data?.tree) {
      const synced = recalculateNetworkTree(res.data.tree);
      const db = readDistributorDb();
      db.networkTree = synced;
      db.teamMembers = buildTeamMembersFromTree(synced, db.teamMembers);
      writeDistributorDb(db);
      return synced;
    }
    throw new Error("Failed to onboard partner into network tree");
  },

  getReferralDashboard: async (): Promise<ReferralDashboardData> => {
    const res = await baseApi.get<{
      myReferralCode: string;
      distributorCode: string;
      shareLinks: { partnerJoinUrl: string; businessRegisterUrl: string };
      invites: Array<Record<string, unknown>>;
      directPartners: NetworkNode[];
      referredBusinesses: ReferralDashboardData["referredBusinesses"];
      summary: ReferralDashboardData["summary"];
    }>("/distributors/referrals");

    const mappedInvites: ReferralRecord[] = (res.data?.invites || []).map((inv) => ({
      id: String(inv.id || inv._id),
      code: String(inv.code || ""),
      inviteeType: (inv.inviteeType as "PARTNER" | "BUSINESS") || "PARTNER",
      inviteeName: String(inv.inviteeName || ""),
      inviteeEmail: String(inv.inviteeEmail || ""),
      inviteePhone: String(inv.inviteePhone || ""),
      city: String(inv.city || ""),
      sentAt: inv.createdAt
        ? new Date(String(inv.createdAt)).toISOString().slice(0, 10)
        : "",
      status: (inv.status as ReferralRecord["status"]) || "Invited",
      commissionEarned: Number(inv.commissionEarned || 0),
      tier: String(inv.tier || "Associate Distributor"),
      sponsorId: inv.sponsorNodeId ? String(inv.sponsorNodeId) : undefined,
      sponsorName: String(inv.sponsorDisplay || inv.sponsorName || ""),
    }));

    return {
      myReferralCode: res.data.myReferralCode,
      distributorCode: res.data.distributorCode,
      shareLinks: res.data.shareLinks,
      invites: mappedInvites,
      directPartners: res.data.directPartners || [],
      referredBusinesses: res.data.referredBusinesses || [],
      summary: res.data.summary,
    };
  },

  listReferrals: async (): Promise<ReferralRecord[]> => {
    const data = await networkApi.getReferralDashboard();
    return data.invites;
  },

  createReferral: async (payload: InviteReferralFormValues): Promise<ReferralRecord> => {
    const res = await baseApi.post<{ referral: Record<string, unknown> }>(
      "/distributors/referrals/invite",
      {
        inviteeType: payload.inviteeType || "PARTNER",
        inviteeName: payload.inviteeName,
        inviteeEmail: payload.inviteeEmail,
        inviteePhone: payload.inviteePhone,
        city: payload.city,
        tier: payload.tier,
        sponsorNodeId: payload.sponsorId,
      },
    );
    const inv = res.data.referral || {};
    return {
      id: String(inv.id || inv._id || `ref-${Date.now()}`),
      code: String(inv.code || ""),
      inviteeType: (inv.inviteeType as "PARTNER" | "BUSINESS") || "PARTNER",
      inviteeName: String(inv.inviteeName || payload.inviteeName),
      inviteeEmail: String(inv.inviteeEmail || payload.inviteeEmail),
      inviteePhone: String(inv.inviteePhone || payload.inviteePhone),
      city: String(inv.city || payload.city),
      sentAt: new Date().toISOString().slice(0, 10),
      status: (inv.status as ReferralRecord["status"]) || "Invited",
      commissionEarned: Number(inv.commissionEarned || 0),
      tier: String(inv.tier || payload.tier),
      sponsorName: String(inv.sponsorName || ""),
    };
  },

  convertReferral: async (referralId: string): Promise<ReferralRecord> => {
    const res = await baseApi.post<{ referral: Record<string, unknown> }>(
      `/distributors/referrals/${encodeURIComponent(referralId)}/place`,
    );
    const inv = res.data.referral || {};
    return {
      id: String(inv.id || inv._id || referralId),
      code: String(inv.code || ""),
      inviteeType: (inv.inviteeType as "PARTNER" | "BUSINESS") || "PARTNER",
      inviteeName: String(inv.inviteeName || ""),
      inviteeEmail: String(inv.inviteeEmail || ""),
      inviteePhone: String(inv.inviteePhone || ""),
      city: String(inv.city || ""),
      sentAt: new Date().toISOString().slice(0, 10),
      status: (inv.status as ReferralRecord["status"]) || "Registered",
      commissionEarned: Number(inv.commissionEarned || 0),
      tier: String(inv.tier || "District Lead"),
      sponsorName: String(inv.sponsorName || ""),
    };
  },

  listTeamMembers: async (): Promise<TeamMember[]> =>
    withFallback(
      async () => {
        const res = await baseApi.get<{ data: TeamMember[] }>("/distributor/team");
        if (Array.isArray(res.data?.data)) return res.data.data;
        throw new Error("Fallback");
      },
      () => {
        const db = readDistributorDb();
        const cleanRoot = recalculateNetworkTree(db.networkTree);
        return buildTeamMembersFromTree(cleanRoot, db.teamMembers);
      },
    ),
};

export const financeApi = {
  getWallet: async (): Promise<WalletSummary> => {
    const res = await baseApi.get<{ data: WalletSummary }>("/distributors/wallet");
    return res.data.data;
  },

  listTransactions: async (): Promise<WalletTransaction[]> => {
    const res = await baseApi.get<{ transactions?: WalletTransaction[]; data?: WalletTransaction[] }>(
      "/distributors/transactions",
    );
    return res.data?.transactions || res.data?.data || [];
  },

  listStatements: async (): Promise<StatementRecord[]> => {
    const res = await baseApi.get<{ statements?: StatementRecord[]; data?: StatementRecord[] }>(
      "/distributors/statements",
    );
    return res.data?.statements || res.data?.data || [];
  },

  requestPayout: async (payload: PayoutRequestFormValues): Promise<WalletTransaction> => {
    const res = await baseApi.post<{ payout?: WalletTransaction; message?: string }>(
      "/distributors/payouts",
      payload,
    );
    return (
      res.data?.payout || {
        id: `wd-${Date.now()}`,
        referenceId: `PAYOUT-${Date.now()}`,
        date: new Date().toLocaleString("en-IN"),
        description: "Distributor Wallet Payout Request",
        type: "Payout",
        direction: "Debit",
        amount: payload.amount,
        balanceAfter: 0,
        status: "Pending",
      }
    );
  },
};

export const growthApi = {
  getMlmPerformance: async (): Promise<MlmPerformanceData> =>
    withFallback(
      async () => {
        const res = await baseApi.get<{ data: MlmPerformanceData }>("/distributor/mlm-performance");
        if (res.data?.data) return res.data.data;
        throw new Error("Fallback");
      },
      () => readDistributorDb().mlmPerformance,
    ),

  listRanks: async (): Promise<RankTier[]> =>
    withFallback(
      async () => {
        const res = await baseApi.get<{ data: RankTier[] }>("/distributor/ranks");
        if (Array.isArray(res.data?.data)) return res.data.data;
        throw new Error("Fallback");
      },
      () => readDistributorDb().ranks,
    ),
};

export type DistributorRecycleBinModule = "locks" | "referrals" | "tickets";

export interface DistributorRecycleBinRecord {
  _id: string;
  type: DistributorRecycleBinModule;
  name: string;
  code: string;
  subtitle: string;
  statusLabel: string;
  deletedAt: string;
  canRestore: boolean;
}

export interface DistributorRecycleBinCounts {
  locks: number;
  referrals: number;
  tickets: number;
}

export const systemApi = {
  getRecycleBinCounts: async (): Promise<DistributorRecycleBinCounts> => {
    const res = await baseApi.get<DistributorRecycleBinCounts>(
      "/distributors/recycle-bin/counts",
    );
    return res.data;
  },

  listRecycleBin: async (params?: {
    type?: DistributorRecycleBinModule;
    search?: string;
  }): Promise<DistributorRecycleBinRecord[]> => {
    const res = await baseApi.get<{ items?: DistributorRecycleBinRecord[] }>(
      "/distributors/recycle-bin",
      { params },
    );
    return res.data?.items || [];
  },

  restoreItem: async (payload: {
    type: DistributorRecycleBinModule;
    id: string;
  }): Promise<{ success: boolean; message: string }> => {
    const res = await baseApi.post<{ success: boolean; message: string }>(
      `/distributors/recycle-bin/${encodeURIComponent(payload.type)}/${encodeURIComponent(payload.id)}/restore`,
    );
    return res.data;
  },

  deletePermanently: async (payload: {
    type: DistributorRecycleBinModule;
    id: string;
  }): Promise<{ success: boolean; message: string }> => {
    const res = await baseApi.delete<{ success: boolean; message: string }>(
      `/distributors/recycle-bin/${encodeURIComponent(payload.type)}/${encodeURIComponent(payload.id)}/clean`,
    );
    return res.data;
  },

  submitSupportTicket: async (
    payload: SupportTicketPayload & { name?: string; email?: string; phone?: string },
  ): Promise<{ ticketId: string; ticket?: SupportTicketRecord }> => {
    const res = await baseApi.post<{
      success?: boolean;
      ticket?: SupportTicketRecord;
      ticketId?: string;
    }>("/support/tickets", {
      name: payload.name || "Distributor Partner",
      email: payload.email || "",
      phone: payload.phone || "",
      subject: payload.subject,
      category: payload.category,
      priority: payload.priority,
      referenceId: payload.referenceId || "",
      message: payload.description,
      attachments: payload.attachments || [],
      source: "distributor_portal",
      appSource: "ILumaaDistributor",
    });
    const ticketId = res.data?.ticket?.ticketId || res.data?.ticketId;
    if (!ticketId) {
      throw new Error("Failed to submit support ticket to server");
    }
    return { ticketId, ticket: res.data?.ticket };
  },

  listMySupportTickets: async (): Promise<SupportTicketRecord[]> => {
    const res = await baseApi.get<{ tickets?: SupportTicketRecord[] }>("/support/my-tickets");
    return res.data?.tickets || [];
  },

  uploadSupportFile: async (file: File): Promise<{ url: string; fileName: string; fileType: string }> => {
    const formData = new FormData();
    formData.append("file", file);
    const res = await baseApi.post<{ url: string; fileName?: string; fileType?: string }>(
      "/support/upload",
      formData,
    );
    return {
      url: res.data.url,
      fileName: res.data.fileName || file.name,
      fileType: res.data.fileType || file.type,
    };
  },
};

export const lockInventoryApi = {
  createPaymentOrder: async (payload: {
    items: Array<{ productId: string; quantity: number }>;
    gateway: "razorpay" | "stripe" | "test_gateway";
    testMode?: boolean;
  }): Promise<{
    success: boolean;
    gateway: string;
    testMode: boolean;
    amount: number;
    currency: string;
    orderId?: string;
    keyId?: string;
    paymentIntentId?: string;
    clientSecret?: string;
    publishableKey?: string;
    receipt: string;
  }> => {
    const res = await baseApi.post("/lock-inventory/create-payment-order", payload);
    return res.data;
  },

  lockStock: async (payload: {
    items: Array<{ productId: string; quantity: number; unitPrice?: number }>;
    expiryDays?: number;
    notes?: string;
    mode?: "LOCKED" | "HELD";
    payment?: {
      gateway: string;
      gatewayOrderId?: string;
      gatewayPaymentId?: string;
      signature?: string;
      amount?: number;
      testMode?: boolean;
    };
  }): Promise<{ success: boolean; message: string; records: LockInventoryRecord[] }> => {
    const res = await baseApi.post<{
      success: boolean;
      message: string;
      records: LockInventoryRecord[];
    }>("/lock-inventory/lock", payload);
    return res.data;
  },

  list: async (params?: {
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<LockInventoryListResponse> => {
    const res = await baseApi.get<LockInventoryListResponse>("/lock-inventory", { params });
    return res.data;
  },

  updateStatus: async (
    id: string,
    payload: {
      action: "CONFIRM_LOCK" | "RELEASE" | "CANCEL" | "CONVERT_TO_ORDER";
      quantity?: number;
      orderNumber?: string;
      note?: string;
    },
  ): Promise<{ success: boolean; message: string; record: LockInventoryRecord }> => {
    const res = await baseApi.patch<{
      success: boolean;
      message: string;
      record: LockInventoryRecord;
    }>(`/lock-inventory/${encodeURIComponent(id)}/status`, payload);
    return res.data;
  },

  updateResalePrice: async (
    id: string,
    resalePrice: number,
  ): Promise<{ success: boolean; message: string; record: LockInventoryRecord }> => {
    const res = await baseApi.patch<{
      success: boolean;
      message: string;
      record: LockInventoryRecord;
    }>(`/lock-inventory/${encodeURIComponent(id)}/resale-price`, { resalePrice });
    return res.data;
  },
};
