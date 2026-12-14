import { useMemo, useState } from "react";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { AlertCircle, CreditCard, Loader2, Lock, ShieldCheck, X } from "lucide-react";

interface LockStripeCheckoutModalProps {
  open: boolean;
  clientSecret: string;
  publishableKey: string;
  amount: number;
  onSuccess: (paymentIntentId: string) => Promise<void>;
  onClose: () => void;
}

function StripePaymentForm({
  amount,
  onSuccess,
  onClose,
}: {
  amount: number;
  onSuccess: (paymentIntentId: string) => Promise<void>;
  onClose: () => void;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [ready, setReady] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setSubmitting(true);
    setErrorMessage("");

    try {
      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        redirect: "if_required",
      });

      if (error) {
        setErrorMessage(error.message || "Payment confirmation failed.");
        return;
      }

      if (paymentIntent && (paymentIntent.status === "succeeded" || paymentIntent.status === "processing")) {
        await onSuccess(paymentIntent.id);
      } else {
        setErrorMessage(`Unexpected payment status: ${paymentIntent?.status || "unknown"}`);
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to complete Stripe payment.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 p-3.5">
        <PaymentElement onReady={() => setReady(true)} />
      </div>

      {errorMessage && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700">
          <AlertCircle size={15} className="shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="flex items-center gap-2 pt-1">
        <button
          type="button"
          onClick={onClose}
          disabled={submitting}
          className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={!stripe || !elements || !ready || submitting}
          className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#004AC6] hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition cursor-pointer disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 size={14} className="animate-spin" />
              <span>Verifying Payment...</span>
            </>
          ) : (
            <>
              <Lock size={14} />
              <span>Pay ₹{amount.toLocaleString("en-IN")} &amp; Lock Stock</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}

export default function LockStripeCheckoutModal({
  open,
  clientSecret,
  publishableKey,
  amount,
  onSuccess,
  onClose,
}: LockStripeCheckoutModalProps) {
  const stripePromise = useMemo(
    () => (publishableKey ? loadStripe(publishableKey) : null),
    [publishableKey],
  );

  if (!open || !clientSecret || !stripePromise) return null;

  return (
    <div className="fixed inset-0 z-[60] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-950/50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-[#004AC6] flex items-center justify-center">
              <CreditCard size={17} />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Stripe Secure Checkout
              </h3>
              <p className="text-[11px] text-slate-500">
                Lock Inventory Payment · ₹{amount.toLocaleString("en-IN")}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <Elements
            stripe={stripePromise}
            options={{
              clientSecret,
              appearance: { theme: "stripe" },
            }}
          >
            <StripePaymentForm amount={amount} onSuccess={onSuccess} onClose={onClose} />
          </Elements>

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 pt-1">
            <ShieldCheck size={13} className="text-emerald-600" />
            <span>256-bit encrypted payment powered by Stripe</span>
          </div>
        </div>
      </div>
    </div>
  );
}
