import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Please enter a valid distributor email address"),
  password: z.string().min(4, "Password must be at least 4 characters"),
  rememberMe: z.boolean().optional(),
});
export type LoginFormValues = z.infer<typeof loginSchema>;

export const createOrderSchema = z.object({
  retailer: z.string().trim().min(3, "Retailer or partner name is required"),
  contact: z.string().trim().min(10, "Valid 10-digit phone number required"),
  email: z
    .string()
    .trim()
    .email("Valid email required")
    .optional()
    .or(z.literal("")),
  city: z.string().trim().min(2, "City is required"),
  state: z.string().trim().min(2, "State is required"),
  paymentStatus: z.enum(["Paid", "Pending", "Credit Terms"]),
  warehouseHub: z.string().trim().min(2, "Origin warehouse hub is required"),
  sku: z.string().trim().min(2, "Please select a SKU"),
  quantity: z.coerce
    .number()
    .int()
    .min(1, "Quantity must be at least 1")
    .max(10000),
  notes: z.string().max(300, "Notes cannot exceed 300 characters").optional(),
});
export type CreateOrderFormValues = z.infer<typeof createOrderSchema>;

export const stockAdjustmentSchema = z.object({
  type: z.enum(["restock", "deduct", "transfer"]),
  quantity: z.coerce.number().int().min(1, "Enter quantity greater than 0"),
  targetWarehouse: z.string().optional(),
  reason: z.string().trim().min(3, "Provide adjustment audit reason"),
});
export type StockAdjustmentFormValues = z.infer<typeof stockAdjustmentSchema>;

export const addSkuSchema = z.object({
  sku: z.string().trim().min(3, "SKU code required (e.g. ILM-NEW-001)"),
  name: z.string().trim().min(3, "Product title required"),
  category: z.string().trim().min(2, "Category required"),
  warehouse: z.string().trim().min(2, "Warehouse hub required"),
  inStock: z.coerce.number().int().min(0, "Stock cannot be negative"),
  threshold: z.coerce.number().int().min(1, "Threshold must be at least 1"),
  unitPrice: z.coerce.number().min(1, "Distributor unit price must be > 0"),
  mrp: z.coerce.number().min(1, "MRP must be > 0"),
});
export type AddSkuFormValues = z.infer<typeof addSkuSchema>;

export const createShipmentSchema = z.object({
  orderId: z.string().trim().min(3, "Order reference ID required"),
  carrier: z.string().trim().min(2, "Select carrier partner"),
  originHub: z.string().trim().min(2, "Origin hub required"),
  destination: z.string().trim().min(4, "Destination hub / address required"),
  packages: z.coerce.number().int().min(1, "At least 1 package box required"),
  weightKg: z.coerce.number().min(0.5, "Weight must be >= 0.5 kg"),
  expectedDate: z.string().trim().min(4, "Expected delivery date required"),
});
export type CreateShipmentFormValues = z.infer<typeof createShipmentSchema>;

export const inviteReferralSchema = z.object({
  inviteeType: z.enum(["PARTNER", "BUSINESS"]).default("PARTNER").optional(),
  inviteeName: z.string().trim().min(2, "Partner or business name is required"),
  inviteeEmail: z.string().trim().email("Enter a valid email address"),
  inviteePhone: z
    .string()
    .trim()
    .min(10, "Enter a valid 10-digit phone number"),
  city: z.string().trim().min(2, "City / Territory is required"),
  tier: z.enum(["Associate Distributor", "Regional Sub-Hub", "Retail Partner", "Merchant Business"]),
  sponsorId: z.string().trim().optional(),
});
export type InviteReferralFormValues = z.infer<typeof inviteReferralSchema>;

export const addNetworkPartnerSchema = z.object({
  sponsorId: z.string().trim().min(1, "Sponsor node is required"),
  name: z.string().trim().min(2, "Partner full name is required"),
  email: z.string().trim().email("Valid email address required"),
  phone: z.string().trim().min(10, "Valid 10-digit phone number required"),
  city: z.string().trim().min(2, "City / Territory is required"),
  tier: z.enum(["Regional Lead", "Sub-Hub Partner", "Associate Distributor"]),
  initialVolume: z.coerce.number().min(0, "Volume cannot be negative"),
});
export type AddNetworkPartnerFormValues = z.infer<
  typeof addNetworkPartnerSchema
>;

export const payoutRequestSchema = z.object({
  amount: z.coerce
    .number()
    .min(500, "Minimum withdrawal amount is ₹500")
    .max(1000000, "Single payout limit is ₹10,00,000"),
  remarks: z.string().max(150).optional(),
});
export type PayoutRequestFormValues = z.infer<typeof payoutRequestSchema>;

export const warehouseSettingsSchema = z.object({
  warehouseName: z.string().trim().min(3, "Warehouse name is required"),
  warehouseCode: z.string().trim().min(2, "Warehouse code is required"),
  gstin: z
    .string()
    .trim()
    .regex(
      /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/,
      "Enter valid 15-character GSTIN",
    )
    .or(z.string().min(10, "Valid GSTIN required")),
  supportEmail: z.string().trim().email("Valid support email required"),
  dispatchCutoffTime: z.string().trim().min(3),
  lowStockAlertThreshold: z.coerce.number().int().min(5).max(1000),
  autoConfirmPrepaidOrders: z.boolean(),
  emailNotifications: z.boolean(),
  smsAlerts: z.boolean(),
  soundAlerts: z.boolean(),
  compactTables: z.boolean(),
});
export type WarehouseSettingsFormValues = z.infer<
  typeof warehouseSettingsSchema
>;

export const supportTicketSchema = z.object({
  subject: z.string().trim().min(4, "Subject must be at least 4 characters"),
  category: z.enum([
    "technical_issue",
    "order_issue",
    "billing_payment",
    "product_inquiry",
    "account_management",
    "general_enquiry",
  ]),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  referenceId: z.string().trim().max(80).optional(),
  description: z
    .string()
    .trim()
    .min(10, "Please describe the issue in at least 10 characters"),
});
export type SupportTicketFormValues = z.infer<typeof supportTicketSchema>;
