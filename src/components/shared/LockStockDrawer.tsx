import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  CreditCard,
  Lock,
  Minus,
  Package,
  Plus,
  ShoppingCart,
  Trash2,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { useLockStockStore } from "../../stores/useLockStockStore";
import { useAppSelector } from "../../redux/store";
import { useWorkspaceStore } from "../../stores/useWorkspaceStore";
import { useLockStockMutation } from "../../hooks/queries/useDistributorQueries";
import { lockInventoryApi } from "../../api/distributorApi";
import LockStripeCheckoutModal from "./LockStripeCheckoutModal";

type PaymentGatewayChoice = "razorpay" | "stripe" | "test_gateway";

function loadRazorpayCheckoutScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window !== "undefined" && (window as unknown as { Razorpay?: unknown }).Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function LockStockDrawer() {
  const navigate = useNavigate();
  const { user } = useAppSelector((state) => state.auth);
  const { settings } = useWorkspaceStore();
  const {
    items,
    drawerOpen,
    setDrawerOpen,
    updateLockedQty,
    removeLockedItem,
    clearLockedStock,
  } = useLockStockStore();

  const [step, setStep] = useState<1 | 2>(1);
  const [reservationNote, setReservationNote] = useState("");
  const [targetHub, setTargetHub] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [expiryDays, setExpiryDays] = useState(7);
  const [gateway, setGateway] = useState<PaymentGatewayChoice>("razorpay");
  const [testMode, setTestMode] = useState(false);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [stripeSession, setStripeSession] = useState<{
    clientSecret: string;
    paymentIntentId: string;
    publishableKey: string;
    amount: number;
  } | null>(null);
  const lockStockMutation = useLockStockMutation();

  const summary = useMemo(() => {
    const skuCount = items.length;
    const totalUnits = items.reduce((sum, i) => sum + i.lockedQty, 0);
    const totalValue = items.reduce(
      (sum, i) => sum + i.unitPrice * i.lockedQty,
      0,
    );
    return { skuCount, totalUnits, totalValue };
  }, [items]);

  if (!drawerOpen) return null;

  const hubName =
    user?.distributorProfile?.warehouseName ||
    settings.warehouseName ||
    "Primary Distributor Hub";
  const distributorId = user?.distributorId || "DIST-HUB";

  const handleCloseDrawer = () => {
    setStripeSession(null);
    setPaymentError(null);
    setDrawerOpen(false);
    setStep(1);
  };

  const finalizeLockAfterPayment = async (paymentPayload: {
    gateway: string;
    gatewayOrderId?: string;
    gatewayPaymentId?: string;
    signature?: string;
    amount?: number;
    testMode?: boolean;
  }) => {
    const resolvedHub = targetHub.trim() || hubName;
    const extraMeta = [
      `Hub: ${resolvedHub} (${distributorId})`,
      contactPhone.trim() ? `Phone: ${contactPhone.trim()}` : "",
      reservationNote.trim(),
    ]
      .filter(Boolean)
      .join(" · ");

    await lockStockMutation.mutateAsync({
      items: items.map((i) => ({
        productId: i.productId,
        quantity: i.lockedQty,
        unitPrice: i.unitPrice,
      })),
      expiryDays,
      notes: extraMeta,
      mode: "LOCKED",
      payment: paymentPayload,
    });
    clearLockedStock();
    setReservationNote("");
    setStripeSession(null);
    setStep(1);
    setDrawerOpen(false);
    navigate("/lock-inventory");
  };

  const handleConfirmAllocation = async () => {
    if (items.length === 0) return;

    const trimmedPhone = contactPhone.trim();
    if (trimmedPhone && trimmedPhone.replace(/\D/g, "").length < 10) {
      const msg = "Please enter a valid 10-digit contact phone number or leave it blank.";
      setPaymentError(msg);
      toast.error(msg);
      return;
    }

    setPaymentError(null);
    setProcessingPayment(true);
    try {
      const orderRes = await lockInventoryApi.createPaymentOrder({
        items: items.map((i) => ({ productId: i.productId, quantity: i.lockedQty })),
        gateway,
        testMode,
      });

      const rzpKey = orderRes.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID;
      const stripePubKey =
        orderRes.publishableKey || import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;

      if (gateway === "razorpay" && !orderRes.testMode) {
        if (!orderRes.orderId || !rzpKey) {
          throw new Error("Razorpay checkout could not be initialized. Check Razorpay configuration.");
        }
        const loaded = await loadRazorpayCheckoutScript();
        const RazorpayCtor = (window as unknown as {
          Razorpay?: new (opts: Record<string, unknown>) => {
            open: () => void;
            on: (event: string, cb: (resp: { error?: { description?: string } }) => void) => void;
          };
        }).Razorpay;
        if (!loaded || !RazorpayCtor) {
          throw new Error("Failed to load Razorpay Checkout SDK. Please check your network.");
        }
        await new Promise<void>((resolve, reject) => {
          const rzp = new RazorpayCtor({
            key: rzpKey,
            amount: Math.round(orderRes.amount * 100),
            currency: "INR",
            name: "ILUMAA Distributor",
            description: `Lock Stock (${summary.skuCount} SKUs)`,
            order_id: orderRes.orderId,
            handler: async (resp: {
              razorpay_payment_id: string;
              razorpay_order_id: string;
              razorpay_signature: string;
            }) => {
              try {
                await finalizeLockAfterPayment({
                  gateway: "razorpay",
                  gatewayOrderId: resp.razorpay_order_id,
                  gatewayPaymentId: resp.razorpay_payment_id,
                  signature: resp.razorpay_signature,
                  amount: orderRes.amount,
                  testMode: false,
                });
                resolve();
              } catch (e) {
                reject(e);
              }
            },
            modal: {
              ondismiss: () => reject(new Error("Payment cancelled")),
            },
            theme: { color: "#004AC6" },
          });
          rzp.on("payment.failed", (resp) => {
            reject(new Error(resp?.error?.description || "Razorpay payment failed"));
          });
          rzp.open();
        });
        return;
      }

      if (gateway === "stripe" && !orderRes.testMode) {
        if (!orderRes.clientSecret || !stripePubKey || stripePubKey.includes("placeholder")) {
          throw new Error("Stripe checkout could not be initialized. Check VITE_STRIPE_PUBLISHABLE_KEY.");
        }
        setStripeSession({
          clientSecret: orderRes.clientSecret,
          paymentIntentId: orderRes.paymentIntentId || "",
          publishableKey: stripePubKey,
          amount: orderRes.amount || summary.totalValue,
        });
        return;
      }

      // Instant Test Mode / Sandbox fallback
      await finalizeLockAfterPayment({
        gateway,
        gatewayOrderId: orderRes.orderId || orderRes.paymentIntentId || orderRes.receipt,
        gatewayPaymentId: `${gateway.toUpperCase()}_${Date.now()}`,
        amount: orderRes.amount || summary.totalValue,
        testMode: orderRes.testMode ?? testMode,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Payment or stock lock failed";
      if (msg !== "Payment cancelled") {
        setPaymentError(msg);
        toast.error(msg);
      }
    } finally {
      setProcessingPayment(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex justify-end"
      onClick={handleCloseDrawer}
    >
      <aside
        role="dialog"
        aria-label="Locked Stock Drawer"
        className="w-full max-w-md h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/50 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-[#004AC6] dark:text-blue-400 border border-blue-100 dark:border-blue-900 flex items-center justify-center">
              <ShoppingCart size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Locked Stock Cart
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/50 text-[#004AC6] dark:text-blue-400 border border-blue-200 dark:border-blue-900 text-[10px] font-black">
                  {summary.skuCount} SKU{summary.skuCount === 1 ? "" : "s"}
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Reserved inventory queue for your distribution hub
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCloseDrawer}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
            aria-label="Close locked stock drawer"
          >
            <X size={18} />
          </button>
        </div>

        {/* 2-Step Progress Strip */}
        {items.length > 0 && (
          <div className="px-5 py-2.5 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2 text-[11px] font-bold shrink-0">
            <button
              type="button"
              onClick={() => setStep(1)}
              className={`flex-1 py-1.5 px-2.5 rounded-lg text-center transition cursor-pointer ${
                step === 1
                  ? "bg-blue-50 dark:bg-blue-950/50 text-[#004AC6] dark:text-blue-400 border border-blue-200 dark:border-blue-800"
                  : "text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800"
              }`}
            >
              1. Review Stock ({summary.skuCount})
            </button>
            <span className="text-slate-300 dark:text-slate-700">→</span>
            <button
              type="button"
              onClick={() => setStep(2)}
              className={`flex-1 py-1.5 px-2.5 rounded-lg text-center transition cursor-pointer ${
                step === 2
                  ? "bg-blue-50 dark:bg-blue-950/50 text-[#004AC6] dark:text-blue-400 border border-blue-200 dark:border-blue-800"
                  : "text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800"
              }`}
            >
              2. Payment &amp; Info
            </button>
          </div>
        )}

        {/* Distributor Hub Info Strip */}
        <div className="px-5 py-3 bg-slate-50/50 dark:bg-slate-800/30 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px] shrink-0">
          <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 font-semibold min-w-0">
            <Building2 size={13} className="text-[#004AC6] shrink-0" />
            <span className="truncate">{hubName}</span>
          </div>
          <span className="font-mono font-bold text-slate-500 dark:text-slate-400 shrink-0">
            {distributorId}
          </span>
        </div>

        {/* Step Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-2">
              <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center">
                <Lock size={22} />
              </div>
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                No stock locked yet
              </p>
              <p className="text-xs text-slate-500 max-w-xs">
                Browse Studio products and click &quot;Lock Stock&quot; to reserve inventory units here.
              </p>
            </div>
          ) : step === 2 ? (
            <div className="space-y-4">
              {/* Payment Gateway Selection */}
              <div className="rounded-2xl bg-slate-50/70 dark:bg-slate-950/50 border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5">
                    <CreditCard size={14} className="text-[#004AC6]" />
                    Select Payment Method
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-700 dark:text-amber-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={testMode}
                      onChange={(e) => setTestMode(e.target.checked)}
                      className="w-3.5 h-3.5 rounded text-amber-600"
                    />
                    Test Mode
                  </label>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "razorpay", label: "Razorpay" },
                    { id: "stripe", label: "Stripe" },
                    { id: "test_gateway", label: "Test Sandbox" },
                  ].map((gw) => (
                    <button
                      key={gw.id}
                      type="button"
                      onClick={() => {
                        setGateway(gw.id as PaymentGatewayChoice);
                        setStripeSession(null);
                        setPaymentError(null);
                      }}
                      className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                        gateway === gw.id
                          ? "bg-[#004AC6] text-white border-[#004AC6] shadow-xs"
                          : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300"
                      }`}
                    >
                      {gw.label}
                    </button>
                  ))}
                </div>

                {paymentError && (
                  <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 px-3 py-2 text-[11px] font-medium text-rose-700 dark:text-rose-300">
                    {paymentError}
                  </div>
                )}
              </div>

              {/* Additional Info */}
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
                <h3 className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                  Additional Allocation Info
                </h3>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                      Lock Expiry
                    </label>
                    <select
                      value={expiryDays}
                      onChange={(e) => setExpiryDays(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#004AC6]"
                    >
                      <option value={3}>3 Days</option>
                      <option value={7}>7 Days</option>
                      <option value={14}>14 Days</option>
                      <option value={30}>30 Days</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                      Contact Phone (Optional)
                    </label>
                    <input
                      type="tel"
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder={user?.phone || "+91 98XXXXXXXX"}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:border-[#004AC6]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Target Warehouse / Hub (Optional)
                  </label>
                  <input
                    type="text"
                    value={targetHub}
                    onChange={(e) => setTargetHub(e.target.value)}
                    placeholder={hubName}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:border-[#004AC6]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Allocation / Dispatch Note (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={reservationNote}
                    onChange={(e) => setReservationNote(e.target.value)}
                    placeholder="e.g. Priority weekend dispatch or special packaging instructions"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:border-[#004AC6] resize-none"
                  />
                </div>
              </div>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.productId}
                className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 shadow-2xs space-y-3"
              >
                <div className="flex items-start gap-3">
                  <div className="w-14 h-14 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 overflow-hidden shrink-0 flex items-center justify-center">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Package size={18} className="text-slate-400" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-xs font-extrabold text-slate-900 dark:text-white line-clamp-2 leading-snug">
                        {item.name}
                      </h3>
                      <button
                        type="button"
                        onClick={() => {
                          removeLockedItem(item.productId);
                          toast.success(`Unlocked ${item.name}`);
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer shrink-0"
                        title="Remove locked item"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[10px] text-slate-500">
                      {item.sku && (
                        <span className="font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                          {item.sku}
                        </span>
                      )}
                      <span>{item.category}</span>
                      <span>• {item.vendor}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                  {/* Qty Stepper */}
                  <div className="flex items-center gap-2">
                    <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 overflow-hidden">
                      <button
                        type="button"
                        onClick={() =>
                          updateLockedQty(item.productId, item.lockedQty - 1)
                        }
                        className="w-7 h-7 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer"
                        aria-label="Decrease locked quantity"
                      >
                        <Minus size={12} />
                      </button>
                      <span className="px-2.5 text-xs font-black text-slate-900 dark:text-white min-w-[28px] text-center">
                        {item.lockedQty}
                      </span>
                      <button
                        type="button"
                        disabled={
                          item.availableStock > 0 &&
                          item.lockedQty >= item.availableStock
                        }
                        onClick={() =>
                          updateLockedQty(item.productId, item.lockedQty + 1)
                        }
                        className="w-7 h-7 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        aria-label="Increase locked quantity"
                      >
                        <Plus size={12} />
                      </button>
                    </div>
                    {item.availableStock > 0 && (
                      <span className="text-[10px] text-slate-400 font-medium">
                        Max {item.availableStock}
                      </span>
                    )}
                  </div>

                  {/* Subtotal */}
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 block">
                      ₹{item.unitPrice.toLocaleString("en-IN")} × {item.lockedQty}
                    </span>
                    <span className="text-xs font-black text-slate-900 dark:text-white">
                      ₹{(item.unitPrice * item.lockedQty).toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Summary & Step Actions */}
        {items.length > 0 && (
          <div className="p-5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 space-y-3.5 shrink-0">
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-500">
                <span>Locked SKUs / Units</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {summary.skuCount} SKUs ({summary.totalUnits} units)
                </span>
              </div>
              <div className="flex justify-between items-baseline pt-1 border-t border-slate-100 dark:border-slate-800">
                <span className="font-bold text-slate-700 dark:text-slate-300">
                  {step === 2 ? "Payable Total" : "Estimated Stock Value"}
                </span>
                <span className="text-base font-black text-[#004AC6] dark:text-blue-400">
                  ₹{summary.totalValue.toLocaleString("en-IN")}
                </span>
              </div>
            </div>

            {step === 1 ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    clearLockedStock();
                    toast.success("Locked stock queue cleared");
                  }}
                  className="px-3.5 py-2.5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-white dark:bg-slate-900 text-rose-600 text-xs font-bold hover:bg-rose-50 dark:hover:bg-rose-950/30 transition cursor-pointer"
                >
                  Clear All
                </button>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#004AC6] hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition cursor-pointer"
                >
                  <span>Continue to Payment</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={processingPayment || lockStockMutation.isPending}
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer disabled:opacity-50"
                >
                  <ArrowLeft size={14} />
                  Back
                </button>
                <button
                  type="button"
                  disabled={processingPayment || lockStockMutation.isPending}
                  onClick={handleConfirmAllocation}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#004AC6] hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition cursor-pointer disabled:opacity-60"
                >
                  <CheckCircle2 size={14} />
                  <span>
                    {processingPayment || lockStockMutation.isPending
                      ? "Processing Payment..."
                      : "Pay & Confirm Lock"}
                  </span>
                  <ArrowRight size={14} />
                </button>
              </div>
            )}
          </div>
        )}
      </aside>

      {stripeSession && (
        <LockStripeCheckoutModal
          open={Boolean(stripeSession)}
          clientSecret={stripeSession.clientSecret}
          publishableKey={stripeSession.publishableKey}
          amount={stripeSession.amount}
          onSuccess={async (paymentIntentId) => {
            await finalizeLockAfterPayment({
              gateway: "stripe",
              gatewayOrderId: stripeSession.paymentIntentId,
              gatewayPaymentId: paymentIntentId,
              amount: stripeSession.amount,
              testMode: false,
            });
          }}
          onClose={() => {
            setStripeSession(null);
            setProcessingPayment(false);
          }}
        />
      )}
    </div>
  );
}
