export type ReportingPeriod = "7d" | "30d" | "this_month" | "last_month";

export interface PeriodKpiSet {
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
}

export const PERIOD_LABELS: Record<ReportingPeriod, string> = {
  "7d": "7 Days",
  "30d": "30 Days",
  this_month: "This Month",
  last_month: "Last Month",
};

export const PERIOD_DATA: Record<ReportingPeriod, PeriodKpiSet> = {
  "7d": {
    totalEarnings: 96450,
    earningsDelta: "+11.4% vs prev 7d",
    totalSales: 84,
    salesDelta: "+8.2% vs prev 7d",
    referralSales: 36,
    referralDelta: "+15.0% vs prev 7d",
    networkMembers: 48,
    networkDelta: "+3 new this week",
    availableInventory: 1420,
    inventoryNote: "32 active SKUs",
    pendingPayouts: 24600,
    payoutNote: "Next settlement: Fri",
    earningsBreakdown: {
      referralCommission: 29800,
      retailProfit: 37400,
      networkCommission: 20250,
      incentives: 9000,
    },
    chartSeries: [
      { label: "Mon", customerSales: 48000, referralSales: 18500, stockResale: 29500, distributorEarnings: 11800 },
      { label: "Tue", customerSales: 54000, referralSales: 21000, stockResale: 33000, distributorEarnings: 13400 },
      { label: "Wed", customerSales: 46500, referralSales: 17200, stockResale: 29300, distributorEarnings: 11100 },
      { label: "Thu", customerSales: 62000, referralSales: 24800, stockResale: 37200, distributorEarnings: 15200 },
      { label: "Fri", customerSales: 68500, referralSales: 27400, stockResale: 41100, distributorEarnings: 16900 },
      { label: "Sat", customerSales: 74000, referralSales: 29600, stockResale: 44400, distributorEarnings: 18350 },
      { label: "Sun", customerSales: 41000, referralSales: 16400, stockResale: 24600, distributorEarnings: 9700 },
    ],
  },
  "30d": {
    totalEarnings: 384250,
    earningsDelta: "+14.2% vs prev 30d",
    totalSales: 312,
    salesDelta: "+9.8% vs prev 30d",
    referralSales: 128,
    referralDelta: "+18.4% vs prev 30d",
    networkMembers: 48,
    networkDelta: "+6 new this month",
    availableInventory: 1420,
    inventoryNote: "32 active SKUs",
    pendingPayouts: 42800,
    payoutNote: "Next settlement: Fri",
    earningsBreakdown: {
      referralCommission: 118400,
      retailProfit: 146200,
      networkCommission: 84650,
      incentives: 35000,
    },
    chartSeries: [
      { label: "Wk 1", customerSales: 315000, referralSales: 124000, stockResale: 191000, distributorEarnings: 81400 },
      { label: "Wk 2", customerSales: 348000, referralSales: 138000, stockResale: 210000, distributorEarnings: 91200 },
      { label: "Wk 3", customerSales: 389000, referralSales: 159000, stockResale: 230000, distributorEarnings: 101850 },
      { label: "Wk 4", customerSales: 422000, referralSales: 174000, stockResale: 248000, distributorEarnings: 109800 },
    ],
  },
  this_month: {
    totalEarnings: 342800,
    earningsDelta: "+12.6% vs last month",
    totalSales: 279,
    salesDelta: "+10.4% vs last month",
    referralSales: 114,
    referralDelta: "+16.9% vs last month",
    networkMembers: 48,
    networkDelta: "+6 new this month",
    availableInventory: 1420,
    inventoryNote: "32 active SKUs",
    pendingPayouts: 42800,
    payoutNote: "Next settlement: Fri",
    earningsBreakdown: {
      referralCommission: 104500,
      retailProfit: 131800,
      networkCommission: 76500,
      incentives: 30000,
    },
    chartSeries: [
      { label: "01–07", customerSales: 298000, referralSales: 118000, stockResale: 180000, distributorEarnings: 76400 },
      { label: "08–14", customerSales: 334000, referralSales: 132000, stockResale: 202000, distributorEarnings: 86900 },
      { label: "15–21", customerSales: 361000, referralSales: 145000, stockResale: 216000, distributorEarnings: 93200 },
      { label: "22–28", customerSales: 339000, referralSales: 136000, stockResale: 203000, distributorEarnings: 86300 },
    ],
  },
  last_month: {
    totalEarnings: 318900,
    earningsDelta: "+7.5% vs prior month",
    totalSales: 264,
    salesDelta: "+6.1% vs prior month",
    referralSales: 102,
    referralDelta: "+11.2% vs prior month",
    networkMembers: 42,
    networkDelta: "+4 joined",
    availableInventory: 1350,
    inventoryNote: "30 active SKUs",
    pendingPayouts: 18500,
    payoutNote: "Settled on cycle close",
    earningsBreakdown: {
      referralCommission: 96400,
      retailProfit: 122500,
      networkCommission: 72000,
      incentives: 28000,
    },
    chartSeries: [
      { label: "Wk 1", customerSales: 274000, referralSales: 104000, stockResale: 170000, distributorEarnings: 71200 },
      { label: "Wk 2", customerSales: 296000, referralSales: 116000, stockResale: 180000, distributorEarnings: 77800 },
      { label: "Wk 3", customerSales: 312000, referralSales: 122000, stockResale: 190000, distributorEarnings: 82400 },
      { label: "Wk 4", customerSales: 331000, referralSales: 130000, stockResale: 201000, distributorEarnings: 87500 },
    ],
  },
};

export interface RecentOrderSample {
  id: string;
  product: string;
  customer: string;
  date: string;
  channel: "Referral Order" | "Distributor Stock Resale";
  amount: number;
  status: "Processing" | "Shipped" | "Delivered" | "Cancelled" | "Returned";
}

export const RECENT_ORDERS_SAMPLE: RecentOrderSample[] = [
  {
    id: "ORD-98421",
    product: "ILUMAA Radiance Vitamin C Serum (30ml)",
    customer: "Ananya Verma",
    date: "08 Dec 2026",
    channel: "Referral Order",
    amount: 2499,
    status: "Delivered",
  },
  {
    id: "ORD-98418",
    product: "Botanical Hair Repair Elixir Kit (Pack of 4)",
    customer: "Karan Mehta",
    date: "08 Dec 2026",
    channel: "Distributor Stock Resale",
    amount: 6840,
    status: "Shipped",
  },
  {
    id: "ORD-98412",
    product: "Artisanal Kashmiri Saffron Night Cream",
    customer: "Priya Nair",
    date: "07 Dec 2026",
    channel: "Referral Order",
    amount: 3299,
    status: "Processing",
  },
  {
    id: "ORD-98405",
    product: "Hydra-Glow Mineral Sunscreen SPF 50",
    customer: "Rohan Kulkarni",
    date: "06 Dec 2026",
    channel: "Distributor Stock Resale",
    amount: 4150,
    status: "Delivered",
  },
  {
    id: "ORD-98399",
    product: "Rosewater & Niacinamide Toning Mist",
    customer: "Sneha Joshi",
    date: "05 Dec 2026",
    channel: "Referral Order",
    amount: 1499,
    status: "Returned",
  },
];

export const RECOMMENDED_PRODUCTS_SAMPLE = [
  {
    id: "rec-1",
    name: "ILUMAA Radiance Vitamin C Serum",
    image: "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=240&q=80",
    price: 1299,
    clicks: 1420,
    orders: 46,
    performance: "Top Converter",
  },
  {
    id: "rec-2",
    name: "Artisanal Kashmiri Saffron Night Cream",
    image: "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=240&q=80",
    price: 2199,
    clicks: 1180,
    orders: 34,
    performance: "High Growth",
  },
  {
    id: "rec-3",
    name: "Botanical Hair Repair Elixir Kit",
    image: "https://images.unsplash.com/photo-1556228720-195a672e8a03?w=240&q=80",
    price: 1799,
    clicks: 960,
    orders: 26,
    performance: "Steady",
  },
  {
    id: "rec-4",
    name: "Hydra-Glow Mineral Sunscreen SPF 50",
    image: "https://images.unsplash.com/photo-1571781926291-c477ebfd024b?w=240&q=80",
    price: 899,
    clicks: 740,
    orders: 22,
    performance: "Growing",
  },
];

export const LOW_STOCK_PRODUCTS_SAMPLE = [
  {
    id: "inv-1",
    name: "ILUMAA Radiance Vitamin C Serum",
    image: "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=240&q=80",
    qty: 6,
    status: "Critical",
  },
  {
    id: "inv-2",
    name: "Artisanal Kashmiri Saffron Night Cream",
    image: "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=240&q=80",
    qty: 11,
    status: "Low Stock",
  },
  {
    id: "inv-3",
    name: "Rosewater & Niacinamide Toning Mist",
    image: "https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?w=240&q=80",
    qty: 14,
    status: "Low Stock",
  },
  {
    id: "inv-4",
    name: "Cold-Pressed Argan Facial Oil",
    image: "https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?w=240&q=80",
    qty: 8,
    status: "Critical",
  },
];

export const NETWORK_LEVELS_SAMPLE = [
  { level: "Level 1 (Direct)", members: 14, active: 13, pct: 100 },
  { level: "Level 2", members: 18, active: 15, pct: 78 },
  { level: "Level 3", members: 11, active: 9, pct: 52 },
  { level: "Level 4", members: 5, active: 4, pct: 28 },
];

export const RECENT_NETWORK_JOINERS_SAMPLE = [
  { name: "Vikramaditya Rao", city: "Pune", level: "Level 1", joined: "07 Dec 2026", status: "Active" },
  { name: "Meera Deshmukh", city: "Nashik", level: "Level 2", joined: "05 Dec 2026", status: "Active" },
  { name: "Siddharth Jain", city: "Jaipur", level: "Level 1", joined: "03 Dec 2026", status: "KYC Pending" },
];

export interface RecentTransactionSample {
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
}

export const RECENT_TRANSACTIONS_SAMPLE: RecentTransactionSample[] = [
  {
    id: "TXN-77412",
    description: "Commission for Referral Order #ORD-98421",
    type: "Referral Commission",
    direction: "credit",
    date: "08 Dec 2026",
    amount: 450,
    status: "Credited",
  },
  {
    id: "TXN-77409",
    description: "Resale margin on Stock Order #ORD-98418",
    type: "Retail Profit",
    direction: "credit",
    date: "08 Dec 2026",
    amount: 1368,
    status: "Credited",
  },
  {
    id: "TXN-77395",
    description: "Weekly bank settlement to HDFC ••••4821",
    type: "Payouts",
    direction: "debit",
    date: "06 Dec 2026",
    amount: 28500,
    status: "Settled",
  },
  {
    id: "TXN-77388",
    description: "Level-2 override from Pune sub-hub volume",
    type: "Network Commission",
    direction: "credit",
    date: "05 Dec 2026",
    amount: 2140,
    status: "Credited",
  },
  {
    id: "TXN-77372",
    description: "Monthly Target Milestone Bonus (Tier 2)",
    type: "Incentives",
    direction: "credit",
    date: "03 Dec 2026",
    amount: 5000,
    status: "Processing",
  },
];
