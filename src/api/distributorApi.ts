import baseApi from "./baseApi";
import { computeDashboardSummary, readDistributorDb, writeDistributorDb } from "./distributorDb";
import type {
  DashboardSummary,
  DistributorOrder,
  InventoryItem,
  MlmPerformanceData,
  NetworkNode,
  OrderStatus,
  RankTier,
  RecycleBinItem,
  ReferralRecord,
  Shipment,
  ShipmentStatus,
  StatementRecord,
  SupportTicketPayload,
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
  findNodeById,
  insertChildNode,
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

export const dashboardApi = {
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
  list: async (): Promise<DistributorOrder[]> =>
    withFallback(
      async () => {
        const res = await baseApi.get<{ orders?: DistributorOrder[]; data?: DistributorOrder[] }>(
          "/distributor/orders",
        );
        const list = res.data?.orders || res.data?.data;
        if (Array.isArray(list)) return list;
        throw new Error("Fallback");
      },
      () => readDistributorDb().orders.filter((o) => !o.isDeleted),
    ),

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
  getTree: async (): Promise<NetworkNode> =>
    withFallback(
      async () => {
        const res = await baseApi.get<{ data: NetworkNode }>("/distributor/network-tree");
        if (res.data?.data) return recalculateNetworkTree(res.data.data);
        throw new Error("Fallback");
      },
      () => recalculateNetworkTree(readDistributorDb().networkTree),
    ),

  addPartnerToTree: async (
    payload: AddNetworkPartnerFormValues,
  ): Promise<NetworkNode> => {
    const db = readDistributorDb();
    const cleanRoot = recalculateNetworkTree(db.networkTree);
    const sponsor = findNodeById(cleanRoot, payload.sponsorId) || cleanRoot;
    const initials = payload.name
      .split(" ")
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

    const rank =
      payload.tier === "Regional Lead"
        ? "Gold"
        : payload.tier === "Sub-Hub Partner"
          ? "Silver"
          : "Bronze";

    const newNode: NetworkNode = {
      id: `node-${Date.now()}`,
      code: `DIST-${Math.floor(410 + Math.random() * 580)}`,
      name: payload.name,
      email: payload.email,
      phone: payload.phone,
      role: payload.tier,
      rank,
      level: sponsor.level + 1,
      sponsorId: sponsor.id,
      sponsorName: sponsor.name,
      city: payload.city,
      joinedAt: new Date().toISOString().slice(0, 10),
      status: "Active",
      personalVolume: payload.initialVolume,
      groupVolume: payload.initialVolume,
      directCount: 0,
      avatarInitials: initials || "NP",
      children: [],
    };

    try {
      await baseApi.post("/distributor/network-tree/partner", newNode);
    } catch {
      // local fallback
    }

    const updatedTree = insertChildNode(cleanRoot, sponsor.id, newNode);
    db.networkTree = updatedTree;
    db.teamMembers = buildTeamMembersFromTree(updatedTree, db.teamMembers);
    writeDistributorDb(db);
    return updatedTree;
  },

  listReferrals: async (): Promise<ReferralRecord[]> =>
    withFallback(
      async () => {
        const res = await baseApi.get<{ data: ReferralRecord[] }>("/distributor/referrals");
        if (Array.isArray(res.data?.data)) return res.data.data;
        throw new Error("Fallback");
      },
      () => readDistributorDb().referrals,
    ),

  createReferral: async (payload: InviteReferralFormValues): Promise<ReferralRecord> => {
    const db = readDistributorDb();
    const cleanRoot = recalculateNetworkTree(db.networkTree);
    const sponsor =
      (payload.sponsorId && findNodeById(cleanRoot, payload.sponsorId)) || cleanRoot;

    const record: ReferralRecord = {
      id: `ref-${Date.now()}`,
      code: `ILM-DIST-${Math.floor(9100 + Math.random() * 899)}`,
      inviteeName: payload.inviteeName,
      inviteeEmail: payload.inviteeEmail,
      inviteePhone: payload.inviteePhone,
      city: payload.city,
      sentAt: new Date().toISOString().slice(0, 10),
      status: "Invited",
      commissionEarned: 0,
      tier: payload.tier,
      sponsorId: sponsor.id,
      sponsorName: sponsor.name,
    };
    db.referrals = [record, ...db.referrals];
    writeDistributorDb(db);
    return record;
  },

  convertReferral: async (referralId: string): Promise<ReferralRecord> => {
    const db = readDistributorDb();
    const ref = db.referrals.find((r) => r.id === referralId);
    if (!ref) throw new Error("Referral not found");

    const cleanRoot = recalculateNetworkTree(db.networkTree);
    const sponsor =
      (ref.sponsorId && findNodeById(cleanRoot, ref.sponsorId)) || cleanRoot;
    const initials = ref.inviteeName
      .split(" ")
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

    const bonus = 5000;
    ref.status = "Converted";
    ref.commissionEarned = bonus;

    const newNode: NetworkNode = {
      id: `node-${Date.now()}`,
      code: `DIST-${Math.floor(500 + Math.random() * 490)}`,
      name: ref.inviteeName,
      email: ref.inviteeEmail,
      phone: ref.inviteePhone,
      role: ref.tier,
      rank: ref.tier === "Regional Sub-Hub" ? "Silver" : "Bronze",
      level: sponsor.level + 1,
      sponsorId: sponsor.id,
      sponsorName: sponsor.name,
      city: ref.city,
      joinedAt: new Date().toISOString().slice(0, 10),
      status: "Active",
      personalVolume: 25000,
      groupVolume: 25000,
      directCount: 0,
      avatarInitials: initials || "NP",
      children: [],
    };

    const updatedTree = insertChildNode(cleanRoot, sponsor.id, newNode);
    db.networkTree = updatedTree;
    db.teamMembers = buildTeamMembersFromTree(updatedTree, db.teamMembers);
    db.wallet.availableBalance += bonus;
    db.wallet.networkBonus += bonus;
    db.wallet.thisMonthEarnings += bonus;
    db.wallet.lifetimeEarnings += bonus;
    db.transactions = [
      {
        id: `txn-${Date.now()}`,
        referenceId: `REF-${Math.floor(100000 + Math.random() * 899999)}`,
        date: new Date().toISOString().slice(0, 16).replace("T", " "),
        description: `Partner Onboarding Bonus — ${ref.inviteeName} placed under ${sponsor.name}`,
        type: "Bonus",
        direction: "Credit",
        amount: bonus,
        balanceAfter: db.wallet.availableBalance,
        status: "Completed",
      },
      ...db.transactions,
    ];

    writeDistributorDb(db);
    return ref;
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
  getWallet: async (): Promise<WalletSummary> =>
    withFallback(
      async () => {
        const res = await baseApi.get<{ data: WalletSummary }>("/distributor/wallet");
        if (res.data?.data) return res.data.data;
        throw new Error("Fallback");
      },
      () => readDistributorDb().wallet,
    ),

  listTransactions: async (): Promise<WalletTransaction[]> =>
    withFallback(
      async () => {
        const res = await baseApi.get<{ data: WalletTransaction[] }>("/distributor/transactions");
        if (Array.isArray(res.data?.data)) return res.data.data;
        throw new Error("Fallback");
      },
      () => readDistributorDb().transactions,
    ),

  listStatements: async (): Promise<StatementRecord[]> =>
    withFallback(
      async () => {
        const res = await baseApi.get<{ data: StatementRecord[] }>("/distributor/statements");
        if (Array.isArray(res.data?.data)) return res.data.data;
        throw new Error("Fallback");
      },
      () => readDistributorDb().statements,
    ),

  requestPayout: async (payload: PayoutRequestFormValues): Promise<WalletTransaction> => {
    const db = readDistributorDb();
    if (payload.amount > db.wallet.availableBalance) {
      throw new Error("Insufficient available wallet balance for this payout");
    }

    db.wallet.availableBalance -= payload.amount;
    const txn: WalletTransaction = {
      id: `txn-${Date.now()}`,
      referenceId: `PAY-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.floor(10 + Math.random() * 89)}`,
      date: new Date().toISOString().slice(0, 16).replace("T", " "),
      description: `NEFT Bank Payout to ${db.wallet.bankAccount.bankName} (${db.wallet.bankAccount.accountNumberMasked})${payload.remarks ? ` — ${payload.remarks}` : ""}`,
      type: "Payout",
      direction: "Debit",
      amount: payload.amount,
      balanceAfter: db.wallet.availableBalance,
      status: "Processing",
    };

    db.transactions = [txn, ...db.transactions];
    writeDistributorDb(db);
    return txn;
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

export const systemApi = {
  listRecycleBin: async (): Promise<RecycleBinItem[]> =>
    readDistributorDb().recycleBin,

  restoreItem: async (binId: string): Promise<void> => {
    const db = readDistributorDb();
    const item = db.recycleBin.find((b) => b.id === binId);
    if (!item) return;

    const meta = (item.payload || {}) as { orderId?: string; inventoryId?: string };
    if (meta.orderId) {
      const order = db.orders.find((o) => o.id === meta.orderId);
      if (order) order.isDeleted = false;
    }
    if (meta.inventoryId) {
      const inv = db.inventory.find((i) => i.id === meta.inventoryId);
      if (inv) inv.isDeleted = false;
    }

    db.recycleBin = db.recycleBin.filter((b) => b.id !== binId);
    writeDistributorDb(db);
  },

  deletePermanently: async (binId: string): Promise<void> => {
    const db = readDistributorDb();
    db.recycleBin = db.recycleBin.filter((b) => b.id !== binId);
    writeDistributorDb(db);
  },

  submitSupportTicket: async (payload: SupportTicketPayload): Promise<{ ticketId: string }> => {
    try {
      const res = await baseApi.post<{ ticketId?: string }>("/support/tickets", payload);
      if (res.data?.ticketId) return { ticketId: res.data.ticketId };
    } catch {
      // fallback ticket ID
    }
    return { ticketId: `TKT-${Math.floor(100000 + Math.random() * 899999)}` };
  },
};
