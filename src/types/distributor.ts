export type OrderStatus =
  | "Pending"
  | "Processing"
  | "In Transit"
  | "Delivered"
  | "Cancelled";

export type PaymentStatus = "Paid" | "Pending" | "Credit Terms" | "Refunded";

export interface OrderItemLine {
  sku: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface DistributorOrder {
  id: string;
  orderNumber: string;
  retailer: string;
  retailerCode?: string;
  contact: string;
  email?: string;
  city: string;
  state: string;
  date: string;
  itemsCount: number;
  totalAmount: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  warehouseHub: string;
  notes?: string;
  items?: OrderItemLine[];
  isDeleted?: boolean;
}

export type StockStatus = "In Stock" | "Low Stock" | "Out of Stock";

export interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  category: string;
  warehouse: string;
  batchNumber: string;
  inStock: number;
  reserved: number;
  threshold: number;
  unitPrice: number;
  mrp: number;
  lastRestocked: string;
  status: StockStatus;
  isDeleted?: boolean;
}

export type ShipmentStatus =
  | "Manifested"
  | "Picked Up"
  | "In Transit"
  | "Out for Delivery"
  | "Delivered"
  | "Delayed";

export interface ShipmentMilestone {
  title: string;
  location: string;
  timestamp: string;
  completed: boolean;
}

export interface Shipment {
  id: string;
  trackingId: string;
  orderId: string;
  carrier: string;
  destination: string;
  originHub: string;
  dispatchDate: string;
  expectedDate: string;
  packages: number;
  weightKg: number;
  status: ShipmentStatus;
  milestones: ShipmentMilestone[];
}

export interface ReferredBusinessNode {
  id: string;
  _id?: string;
  businessName: string;
  subdomain?: string;
  status?: string;
  verificationStatus?: string;
  email?: string;
  city?: string;
  state?: string;
  referralCode?: string;
  referralLevel?: number;
  createdAt?: string;
}

export interface NetworkNode {
  id: string;
  code: string;
  name: string;
  email?: string;
  phone?: string;
  role: string;
  rank: string;
  level: number;
  sponsorId?: string;
  sponsorName?: string;
  city: string;
  joinedAt: string;
  status: "Active" | "Inactive" | "Pending";
  personalVolume: number;
  groupVolume: number;
  overrideRate?: number;
  commissionContribution?: number;
  directCount: number;
  avatarInitials: string;
  generation?: number;
  generationLabel?: string;
  isGenerationEligible?: boolean;
  generationPct?: number;
  uplineLevel?: number;
  levelLabel?: string;
  isLevelEligible?: boolean;
  levelPct?: number;
  isCommissionEligible?: boolean;
  referredBusinesses?: ReferredBusinessNode[];
  referredBusinessesCount?: number;
  teamReferredBusinessesCount?: number;
  children?: NetworkNode[];
}

export interface LockInventoryRecord {
  _id: string;
  referenceId: string;
  distributor: string;
  distributorCode: string;
  distributorName: string;
  business: string;
  businessName: string;
  vendor?: string | null;
  vendorName?: string;
  product: string;
  productName: string;
  sku: string;
  productImage?: string;
  lockedQuantity: number;
  remainingQuantity: number;
  costPrice: number;
  distributorResalePrice: number;
  sellingPrice: number;
  totalLockValue: number;
  status:
    | "HELD"
    | "LOCKED"
    | "PARTIALLY_CONVERTED"
    | "CONVERTED_TO_ORDER"
    | "RELEASED"
    | "EXPIRED"
    | "CANCELLED";
  lockDate: string;
  expiryDate?: string | null;
  notes?: string;
  orderNumber?: string;
  auditTrail?: Array<{
    action: string;
    quantity: number;
    previousStatus: string;
    newStatus: string;
    actorRole: string;
    note: string;
    timestamp: string;
  }>;
}

export interface LockInventoryListResponse {
  success: boolean;
  records: LockInventoryRecord[];
  summary: {
    totalRecords: number;
    totalLockedUnits: number;
    totalHoldUnits: number;
    totalConvertedUnits: number;
    totalValue: number;
  };
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface MlmSummaryData {
  config: {
    generationConfig: {
      enabled: boolean;
      maxGenerations: number;
      rules: Array<{
        generation: number;
        label: string;
        percentage: number;
        enabled: boolean;
      }>;
    };
    levelConfig: {
      enabled: boolean;
      maxLevels: number;
      rules: Array<{
        level: number;
        code: string;
        name: string;
        percentage: number;
        enabled: boolean;
      }>;
    };
    combinationRule: string;
    poolDecayRatio?: number;
    allowedPoolLevels?: number;
    visibility: {
      fullTreeToSuperAdmin: boolean;
      distributorShowEligibleOnly: boolean;
      distributorShowUpline: boolean;
    };
  };
  upline: Array<{
    id: string;
    code: string;
    name: string;
    uplineLevel: number;
    levelLabel: string;
    isLevelEligible: boolean;
  }>;
  records: Array<{
    _id: string;
    transactionId: string;
    sourceDistributorCode: string;
    beneficiaryDistributorCode: string;
    dimension: string;
    generationLabel?: string;
    levelLabel?: string;
    percentage: number;
    commissionAmount: number;
    transactionAmount: number;
    status: string;
    createdAt: string;
  }>;
}

export interface ProductRecommendationTracking {
  _id: string;
  product: string;
  productName: string;
  productImage?: string;
  sellingPrice: number;
  commissionPct: number;
  clicks: number;
  ordersCount: number;
  totalOrderValue: number;
  totalCommissionEarned: number;
  lastRecommendedAt: string;
  lastOrderAt?: string | null;
}

export interface RecommendationsTrackingResponse {
  success: boolean;
  summary: {
    totalRecommendedProducts: number;
    totalClicks: number;
    totalOrders: number;
    totalOrderValue: number;
    totalCommissionEarned: number;
  };
  recommendations: ProductRecommendationTracking[];
  commissionRecords: Array<{
    _id: string;
    transactionId: string;
    productName?: string;
    poolAmount?: number;
    weight?: number;
    levelLabel?: string;
    percentage: number;
    commissionAmount: number;
    transactionAmount: number;
    status: string;
    createdAt: string;
  }>;
  poolConfig: {
    decayRatio: number;
    allowedLevels: number;
  };
}

export interface ReferralRecord {
  id: string;
  code: string;
  inviteeType?: "PARTNER" | "BUSINESS";
  inviteeName: string;
  inviteeEmail: string;
  inviteePhone: string;
  city: string;
  sentAt: string;
  status: "Converted" | "Registered" | "Invited" | "Expired";
  commissionEarned: number;
  tier: string;
  sponsorId?: string;
  sponsorName?: string;
}

export interface ReferralDashboardData {
  myReferralCode: string;
  distributorCode: string;
  shareLinks: {
    partnerJoinUrl: string;
    businessRegisterUrl: string;
  };
  invites: ReferralRecord[];
  directPartners: NetworkNode[];
  referredBusinesses: ReferredBusinessNode[];
  summary: {
    totalInvites: number;
    directPartnersCount: number;
    referredBusinessesCount: number;
    convertedCount: number;
    totalReferralCommission: number;
  };
}

export interface TeamMember {
  id: string;
  nodeId?: string;
  code: string;
  name: string;
  email: string;
  phone: string;
  region: string;
  sponsorName?: string;
  rank: string;
  level: number;
  monthlySales: number;
  ordersCompleted: number;
  status: "Active" | "Inactive" | "Suspended";
  joinedDate: string;
  kycVerified: boolean;
}

export interface WalletSummary {
  availableBalance: number;
  pendingClearance: number;
  lifetimeEarnings: number;
  thisMonthEarnings: number;
  totalWithdrawn?: number;
  directCommission: number;
  networkBonus: number;
  rankIncentive: number;
  commissionEarned?: number;
  resaleEarnings?: number;
  resaleOrdersCount?: number;
  totalLockInvested?: number;
  bankAccount: {
    bankName: string;
    accountNumberMasked: string;
    ifsc: string;
    holderName: string;
    verified: boolean;
  };
}

export type TransactionType =
  | "Commission"
  | "Bonus"
  | "Payout"
  | "Stock Lock"
  | "Order Settlement"
  | "Adjustment";

export interface WalletTransaction {
  id: string;
  referenceId: string;
  date: string;
  description: string;
  type: TransactionType;
  direction: "Credit" | "Debit";
  amount: number;
  balanceAfter: number;
  status: "Completed" | "Pending" | "Processing" | "Failed";
}

export interface StatementRecord {
  id: string;
  period: string;
  statementNo: string;
  generatedDate: string;
  grossEarnings: number;
  tdsDeducted: number;
  gstAmount: number;
  netPayable: number;
  payoutStatus: "Settled" | "Processing" | "Scheduled";
}

export interface MlmPerformanceData {
  currentRank: string;
  nextRank: string;
  personalVolume: number;
  personalTarget: number;
  groupVolume: number;
  groupTarget: number;
  activeLegs: number;
  qualifiedLegs: number;
  conversionRate: number;
  monthlyVolumeHistory: Array<{
    month: string;
    pv: number;
    gv: number;
    earnings: number;
  }>;
  commissionSplit: Array<{
    source: string;
    amount: number;
    percentage: number;
    color: string;
  }>;
}

export interface RankTier {
  id: string;
  name: string;
  badgeColor: string;
  minGroupVolume: number;
  minPersonalVolume: number;
  minDirectPartners: number;
  commissionRate: string;
  rewardBonus: number;
  perks: string[];
  unlocked: boolean;
  isCurrent: boolean;
}

export interface DashboardSummary {
  totalDispatches: number;
  dispatchesChange: string;
  warehouseUnits: number;
  activeSkus: number;
  shipmentsInTransit: number;
  arrivingToday: number;
  fulfilledVolume: number;
  volumeChange: string;
  walletBalance: number;
  networkSize: number;
  monthlyRevenueSeries: Array<{
    label: string;
    dispatches: number;
    revenue: number;
  }>;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type:
    | "order"
    | "inventory"
    | "shipment"
    | "wallet"
    | "network"
    | "system"
    | "onboarding"
    | "kyc"
    | "reminder"
    | "alert"
    | "payment"
    | "support";
  createdAt: string;
  read: boolean;
  link?: string;
  actionLabel?: string;
  priority?: "low" | "normal" | "high" | "urgent";
}

export interface RecycleBinItem {
  id: string;
  entityType: "Order" | "Inventory SKU" | "Referral" | "Draft Report";
  title: string;
  subtitle: string;
  deletedAt: string;
  deletedBy: string;
  payload?: unknown;
}

export interface SupportTicketPayload {
  subject: string;
  category:
    | "technical_issue"
    | "order_issue"
    | "billing_payment"
    | "product_inquiry"
    | "account_management"
    | "general_enquiry";
  priority: "low" | "medium" | "high" | "urgent";
  description: string;
  referenceId?: string;
  attachments?: Array<{ url: string; fileName?: string; fileType?: string }>;
}

export interface SupportTicketRecord {
  _id: string;
  ticketId: string;
  subject: string;
  category: string;
  priority: string;
  status: string;
  message: string;
  referenceId?: string;
  adminNotes?: string;
  createdAt: string;
}

export interface DistributorSettingsState {
  warehouseName: string;
  warehouseCode: string;
  gstin: string;
  supportEmail: string;
  dispatchCutoffTime: string;
  lowStockAlertThreshold: number;
  autoConfirmPrepaidOrders: boolean;
  emailNotifications: boolean;
  smsAlerts: boolean;
  soundAlerts: boolean;
  compactTables: boolean;
}
