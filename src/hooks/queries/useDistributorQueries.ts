import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  dashboardApi,
  financeApi,
  growthApi,
  inventoryApi,
  lockInventoryApi,
  networkApi,
  ordersApi,
  shipmentsApi,
  systemApi,
} from "../../api/distributorApi";
import { extractApiError } from "../../api/baseApi";
import type { OrderStatus, ShipmentStatus, SupportTicketPayload } from "../../types/distributor";
import type {
  AddNetworkPartnerFormValues,
  AddSkuFormValues,
  CreateOrderFormValues,
  CreateShipmentFormValues,
  InviteReferralFormValues,
  PayoutRequestFormValues,
  StockAdjustmentFormValues,
} from "../../schemas/distributorSchemas";

export const queryKeys = {
  dashboard: ["distributor", "dashboard"] as const,
  orders: ["distributor", "orders"] as const,
  inventory: ["distributor", "inventory"] as const,
  lockInventory: ["distributor", "lock-inventory"] as const,
  shipments: ["distributor", "shipments"] as const,
  networkTree: ["distributor", "network-tree"] as const,
  mlmSummary: ["distributor", "mlm-summary"] as const,
  recommendationsTracking: ["distributor", "recommendations-tracking"] as const,
  referrals: ["distributor", "referrals"] as const,
  referralDashboard: ["distributor", "referral-dashboard"] as const,
  mySupportTickets: ["distributor", "support-tickets"] as const,
  team: ["distributor", "team"] as const,
  wallet: ["distributor", "wallet"] as const,
  transactions: ["distributor", "transactions"] as const,
  statements: ["distributor", "statements"] as const,
  mlmPerformance: ["distributor", "mlm-performance"] as const,
  ranks: ["distributor", "ranks"] as const,
  recycleBin: ["distributor", "recycle-bin"] as const,
};

export function useDashboardOverview(params?: {
  period?: string;
  from?: string;
  to?: string;
}) {
  return useQuery({
    queryKey: [...queryKeys.dashboard, params?.period || "30d", params?.from || "", params?.to || ""],
    queryFn: () => dashboardApi.getOverview(params),
  });
}

export function useDashboardSummary() {
  return useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: dashboardApi.getSummary,
  });
}

export function useOrdersQuery() {
  return useQuery({
    queryKey: queryKeys.orders,
    queryFn: ordersApi.list,
  });
}

export function useCreateOrderMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateOrderFormValues) => ordersApi.create(payload),
    onSuccess: (order) => {
      qc.invalidateQueries({ queryKey: queryKeys.orders });
      qc.invalidateQueries({ queryKey: queryKeys.inventory });
      qc.invalidateQueries({ queryKey: queryKeys.dashboard });
      toast.success(`Dispatch order ${order.orderNumber} created`);
    },
    onError: (err) => toast.error(extractApiError(err, "Failed to create order")),
  });
}

export function useUpdateOrderStatusMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: OrderStatus }) =>
      ordersApi.updateStatus(id, status),
    onSuccess: (order) => {
      qc.invalidateQueries({ queryKey: queryKeys.orders });
      qc.invalidateQueries({ queryKey: queryKeys.dashboard });
      toast.success(`Order ${order.orderNumber} marked ${order.status}`);
    },
    onError: (err) => toast.error(extractApiError(err, "Failed to update order status")),
  });
}

export function useArchiveOrderMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => ordersApi.moveToRecycleBin(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.orders });
      qc.invalidateQueries({ queryKey: queryKeys.recycleBin });
      qc.invalidateQueries({ queryKey: queryKeys.dashboard });
      toast.success("Order moved to Recycle Bin");
    },
  });
}

export function useInventoryQuery() {
  return useQuery({
    queryKey: queryKeys.inventory,
    queryFn: inventoryApi.list,
  });
}

export function useAdjustStockMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: StockAdjustmentFormValues }) =>
      inventoryApi.adjustStock(id, payload),
    onSuccess: (item) => {
      qc.invalidateQueries({ queryKey: queryKeys.inventory });
      qc.invalidateQueries({ queryKey: queryKeys.dashboard });
      toast.success(`Updated stock for ${item.sku} (${item.inStock} units)`);
    },
    onError: (err) => toast.error(extractApiError(err, "Failed to adjust stock")),
  });
}

export function useAddSkuMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: AddSkuFormValues) => inventoryApi.addSku(payload),
    onSuccess: (item) => {
      qc.invalidateQueries({ queryKey: queryKeys.inventory });
      qc.invalidateQueries({ queryKey: queryKeys.dashboard });
      toast.success(`SKU ${item.sku} added to warehouse inventory`);
    },
    onError: (err) => toast.error(extractApiError(err, "Failed to add SKU")),
  });
}

export function useArchiveSkuMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => inventoryApi.archiveSku(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.inventory });
      qc.invalidateQueries({ queryKey: queryKeys.recycleBin });
      qc.invalidateQueries({ queryKey: queryKeys.dashboard });
      toast.success("SKU archived to Recycle Bin");
    },
  });
}

export function useShipmentsQuery() {
  return useQuery({
    queryKey: queryKeys.shipments,
    queryFn: shipmentsApi.list,
  });
}

export function useCreateShipmentMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateShipmentFormValues) => shipmentsApi.create(payload),
    onSuccess: (shp) => {
      qc.invalidateQueries({ queryKey: queryKeys.shipments });
      qc.invalidateQueries({ queryKey: queryKeys.orders });
      qc.invalidateQueries({ queryKey: queryKeys.dashboard });
      toast.success(`Waybill ${shp.trackingId} manifested`);
    },
    onError: (err) => toast.error(extractApiError(err, "Failed to create shipment")),
  });
}

export function useAdvanceShipmentMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: ShipmentStatus }) =>
      shipmentsApi.advanceStatus(id, status),
    onSuccess: (shp) => {
      qc.invalidateQueries({ queryKey: queryKeys.shipments });
      toast.success(`Shipment ${shp.trackingId} marked ${shp.status}`);
    },
  });
}

export function useNetworkTreeQuery() {
  return useQuery({
    queryKey: queryKeys.networkTree,
    queryFn: networkApi.getTree,
  });
}

export function useMlmSummaryQuery() {
  return useQuery({
    queryKey: queryKeys.mlmSummary,
    queryFn: networkApi.getMlmSummary,
  });
}

export function useRecommendationsTrackingQuery() {
  return useQuery({
    queryKey: queryKeys.recommendationsTracking,
    queryFn: networkApi.getRecommendationsTracking,
  });
}

export function useAddNetworkPartnerMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: AddNetworkPartnerFormValues) =>
      networkApi.addPartnerToTree(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.networkTree });
      qc.invalidateQueries({ queryKey: queryKeys.team });
      qc.invalidateQueries({ queryKey: queryKeys.dashboard });
      toast.success("Partner added to genealogy network tree");
    },
    onError: (err) => toast.error(extractApiError(err, "Failed to add network partner")),
  });
}

export function useReferralsQuery() {
  return useQuery({
    queryKey: queryKeys.referrals,
    queryFn: networkApi.listReferrals,
  });
}

export function useReferralDashboardQuery() {
  return useQuery({
    queryKey: queryKeys.referralDashboard,
    queryFn: networkApi.getReferralDashboard,
  });
}

export function useMySupportTicketsQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.mySupportTickets,
    queryFn: systemApi.listMySupportTickets,
    enabled,
  });
}

export function useCreateReferralMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: InviteReferralFormValues) => networkApi.createReferral(payload),
    onSuccess: (ref) => {
      qc.invalidateQueries({ queryKey: queryKeys.referrals });
      qc.invalidateQueries({ queryKey: queryKeys.referralDashboard });
      toast.success(`Invite dispatched to ${ref.inviteeName}`);
    },
    onError: (err) => toast.error(extractApiError(err, "Failed to send invite")),
  });
}

export function useConvertReferralMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (referralId: string) => networkApi.convertReferral(referralId),
    onSuccess: (ref) => {
      qc.invalidateQueries({ queryKey: queryKeys.referrals });
      qc.invalidateQueries({ queryKey: queryKeys.referralDashboard });
      qc.invalidateQueries({ queryKey: queryKeys.networkTree });
      qc.invalidateQueries({ queryKey: queryKeys.team });
      qc.invalidateQueries({ queryKey: queryKeys.wallet });
      qc.invalidateQueries({ queryKey: queryKeys.transactions });
      qc.invalidateQueries({ queryKey: queryKeys.dashboard });
      toast.success(`${ref.inviteeName} placed into Network Tree for KYC activation`);
    },
    onError: (err) => toast.error(extractApiError(err, "Failed to place referral partner")),
  });
}

export function useTeamMembersQuery() {
  return useQuery({
    queryKey: queryKeys.team,
    queryFn: networkApi.listTeamMembers,
  });
}

export function useWalletQuery() {
  return useQuery({
    queryKey: queryKeys.wallet,
    queryFn: financeApi.getWallet,
  });
}

export function useTransactionsQuery() {
  return useQuery({
    queryKey: queryKeys.transactions,
    queryFn: financeApi.listTransactions,
  });
}

export function useStatementsQuery() {
  return useQuery({
    queryKey: queryKeys.statements,
    queryFn: financeApi.listStatements,
  });
}

export function useRequestPayoutMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: PayoutRequestFormValues) => financeApi.requestPayout(payload),
    onSuccess: (txn) => {
      qc.invalidateQueries({ queryKey: queryKeys.wallet });
      qc.invalidateQueries({ queryKey: queryKeys.transactions });
      qc.invalidateQueries({ queryKey: queryKeys.dashboard });
      toast.success(`Payout ${txn.referenceId} submitted for processing`);
    },
    onError: (err) => toast.error(extractApiError(err, "Payout request failed")),
  });
}

export function useMlmPerformanceQuery() {
  return useQuery({
    queryKey: queryKeys.mlmPerformance,
    queryFn: growthApi.getMlmPerformance,
  });
}

export function useRanksQuery() {
  return useQuery({
    queryKey: queryKeys.ranks,
    queryFn: growthApi.listRanks,
  });
}

export function useRecycleBinCountsQuery() {
  return useQuery({
    queryKey: [...queryKeys.recycleBin, "counts"],
    queryFn: systemApi.getRecycleBinCounts,
  });
}

export function useRecycleBinQuery(params: {
  type: "locks" | "referrals" | "tickets";
  search?: string;
}) {
  return useQuery({
    queryKey: [...queryKeys.recycleBin, params.type, params.search || ""],
    queryFn: () => systemApi.listRecycleBin(params),
  });
}

export function useRestoreRecycleItemMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { type: "locks" | "referrals" | "tickets"; id: string }) =>
      systemApi.restoreItem(payload),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: queryKeys.recycleBin });
      qc.invalidateQueries({ queryKey: queryKeys.referrals });
      qc.invalidateQueries({ queryKey: queryKeys.referralDashboard });
      qc.invalidateQueries({ queryKey: queryKeys.mySupportTickets });
      qc.invalidateQueries({ queryKey: queryKeys.dashboard });
      toast.success(res.message || "Record restored successfully");
    },
    onError: (err) => toast.error(extractApiError(err, "Failed to restore record")),
  });
}

export function useDeleteRecycleItemMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { type: "locks" | "referrals" | "tickets"; id: string }) =>
      systemApi.deletePermanently(payload),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: queryKeys.recycleBin });
      toast.success(res.message || "Record permanently deleted");
    },
    onError: (err) => toast.error(extractApiError(err, "Failed to delete record")),
  });
}

export function useSubmitSupportTicketMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (
      payload: SupportTicketPayload & { name?: string; email?: string; phone?: string },
    ) => systemApi.submitSupportTicket(payload),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: queryKeys.mySupportTickets });
      toast.success(`Support ticket ${res.ticketId} submitted`);
    },
    onError: (err) => toast.error(extractApiError(err, "Unable to submit ticket")),
  });
}

export function useLockInventoryQuery(params?: {
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}) {
  return useQuery({
    queryKey: [...queryKeys.lockInventory, params],
    queryFn: () => lockInventoryApi.list(params),
  });
}

export function useLockStockMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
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
    }) => lockInventoryApi.lockStock(payload),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: queryKeys.lockInventory });
      qc.invalidateQueries({ queryKey: queryKeys.inventory });
      qc.invalidateQueries({ queryKey: queryKeys.transactions });
      qc.invalidateQueries({ queryKey: queryKeys.wallet });
      qc.invalidateQueries({ queryKey: queryKeys.statements });
      qc.invalidateQueries({ queryKey: queryKeys.dashboard });
      const refs = (res.records || []).map((r) => r.referenceId).join(", ");
      toast.success(refs ? `Stock locked: ${refs}` : res.message);
    },
    onError: (err) => toast.error(extractApiError(err, "Failed to lock stock")),
  });
}

export function useUpdateLockStatusMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: {
        action: "CONFIRM_LOCK" | "RELEASE" | "CANCEL" | "CONVERT_TO_ORDER";
        quantity?: number;
        orderNumber?: string;
        note?: string;
      };
    }) => lockInventoryApi.updateStatus(id, payload),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: queryKeys.lockInventory });
      qc.invalidateQueries({ queryKey: queryKeys.inventory });
      qc.invalidateQueries({ queryKey: queryKeys.orders });
      toast.success(res.message);
    },
    onError: (err) => toast.error(extractApiError(err, "Failed to update lock status")),
  });
}

export function useUpdateLockResalePriceMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, resalePrice }: { id: string; resalePrice: number }) =>
      lockInventoryApi.updateResalePrice(id, resalePrice),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: queryKeys.lockInventory });
      toast.success(res.message);
    },
    onError: (err) => toast.error(extractApiError(err, "Failed to update resell price")),
  });
}
