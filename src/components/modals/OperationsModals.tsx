import { useState } from "react";
import Modal from "../common/Modal";
import {
  createShipmentSchema,
  inviteReferralSchema,
  payoutRequestSchema,
} from "../../schemas/distributorSchemas";
import {
  useCreateReferralMutation,
  useCreateShipmentMutation,
  useNetworkTreeQuery,
  useRequestPayoutMutation,
} from "../../hooks/queries/useDistributorQueries";
import { flattenNetworkTree } from "../../utils/networkEngine";
import { formatCurrency } from "../../utils/formatters";

export function CreateShipmentModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const createShipment = useCreateShipmentMutation();
  const [form, setForm] = useState({
    orderId: "ORD-9482",
    carrier: "Blue Dart Express",
    originHub: "ILumaa Central Hub - Delhi",
    destination: "",
    packages: 6,
    weightKg: 24.5,
    expectedDate: "2026-12-06",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = createShipmentSchema.safeParse(form);
    if (!parsed.success) {
      const nextErr: Record<string, string> = {};
      parsed.error.issues.forEach((iss) => {
        nextErr[String(iss.path[0] || "form")] = iss.message;
      });
      setErrors(nextErr);
      return;
    }
    setErrors({});
    await createShipment.mutateAsync(parsed.data);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Generate Linehaul Waybill"
      subtitle="Manifest cartons and book carrier pickup for a wholesale order"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Order ID *
            </label>
            <input
              type="text"
              value={form.orderId}
              onChange={(e) => setForm({ ...form, orderId: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
            />
            {errors.orderId && <p className="text-[11px] text-rose-600 mt-1">{errors.orderId}</p>}
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Carrier Partner
            </label>
            <select
              value={form.carrier}
              onChange={(e) => setForm({ ...form, carrier: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
            >
              <option value="Blue Dart Express">Blue Dart Express</option>
              <option value="Delhivery Surface Cargo">Delhivery Surface Cargo</option>
              <option value="Ecom Express Linehaul">Ecom Express Linehaul</option>
              <option value="DTDC Prime Freight">DTDC Prime Freight</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
            Destination Depot / Address *
          </label>
          <input
            type="text"
            value={form.destination}
            onChange={(e) => setForm({ ...form, destination: e.target.value })}
            placeholder="e.g. Apex Wellness Hub, Gomti Nagar, Lucknow"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
          />
          {errors.destination && (
            <p className="text-[11px] text-rose-600 mt-1">{errors.destination}</p>
          )}
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Cartons
            </label>
            <input
              type="number"
              min={1}
              value={form.packages}
              onChange={(e) => setForm({ ...form, packages: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Weight (kg)
            </label>
            <input
              type="number"
              step="0.5"
              value={form.weightKg}
              onChange={(e) => setForm({ ...form, weightKg: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              ETA Date
            </label>
            <input
              type="date"
              value={form.expectedDate}
              onChange={(e) => setForm({ ...form, expectedDate: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={createShipment.isPending}
            className="px-4 py-2 rounded-xl bg-[#004AC6] hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
          >
            {createShipment.isPending ? "Manifesting..." : "Create Waybill"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function ReferralInviteModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { data: rootTree } = useNetworkTreeQuery();
  const createReferral = useCreateReferralMutation();
  const allNodes = rootTree ? flattenNetworkTree(rootTree) : [];
  const [form, setForm] = useState({
    inviteeType: "PARTNER" as "PARTNER" | "BUSINESS",
    inviteeName: "",
    inviteeEmail: "",
    inviteePhone: "",
    city: "",
    tier: "Associate Distributor" as
      | "Associate Distributor"
      | "Regional Sub-Hub"
      | "Retail Partner"
      | "Merchant Business",
    sponsorId: rootTree?.id || "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = inviteReferralSchema.safeParse(form);
    if (!parsed.success) {
      const nextErr: Record<string, string> = {};
      parsed.error.issues.forEach((iss) => {
        nextErr[String(iss.path[0] || "form")] = iss.message;
      });
      setErrors(nextErr);
      return;
    }
    setErrors({});
    await createReferral.mutateAsync(parsed.data);
    setForm({
      inviteeType: "PARTNER",
      inviteeName: "",
      inviteeEmail: "",
      inviteePhone: "",
      city: "",
      tier: "Associate Distributor",
      sponsorId: rootTree?.id || "",
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Invite Partner or Business to MLM Network"
      subtitle="Send a tracked onboarding invitation linked to your MLM sponsor tree"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          {(["PARTNER", "BUSINESS"] as const).map((kind) => (
            <button
              key={kind}
              type="button"
              onClick={() =>
                setForm({
                  ...form,
                  inviteeType: kind,
                  tier: kind === "BUSINESS" ? "Merchant Business" : "Associate Distributor",
                })
              }
              className={`py-2 px-3 rounded-xl border text-xs font-bold transition cursor-pointer ${
                form.inviteeType === kind
                  ? "border-[#004AC6] bg-blue-50/70 dark:bg-blue-950/40 text-[#004AC6]"
                  : "border-slate-200 dark:border-slate-700 text-slate-500"
              }`}
            >
              {kind === "PARTNER" ? "Distributor Partner" : "Merchant Business"}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Partner Full Name *
            </label>
            <input
              type="text"
              value={form.inviteeName}
              onChange={(e) => setForm({ ...form, inviteeName: e.target.value })}
              placeholder="e.g. Aarohi Kulkarni"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
            {errors.inviteeName && (
              <p className="text-[11px] text-rose-600 mt-1">{errors.inviteeName}</p>
            )}
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Territory / City *
            </label>
            <input
              type="text"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              placeholder="Pune, MH"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
            {errors.city && <p className="text-[11px] text-rose-600 mt-1">{errors.city}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Partner Email *
            </label>
            <input
              type="email"
              value={form.inviteeEmail}
              onChange={(e) => setForm({ ...form, inviteeEmail: e.target.value })}
              placeholder="partner@domain.in"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
            {errors.inviteeEmail && (
              <p className="text-[11px] text-rose-600 mt-1">{errors.inviteeEmail}</p>
            )}
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Phone Number *
            </label>
            <input
              type="text"
              value={form.inviteePhone}
              onChange={(e) => setForm({ ...form, inviteePhone: e.target.value })}
              placeholder="+91 98220 11223"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
            {errors.inviteePhone && (
              <p className="text-[11px] text-rose-600 mt-1">{errors.inviteePhone}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Onboarding Partner Tier
            </label>
            <select
              value={form.tier}
              onChange={(e) =>
                setForm({
                  ...form,
                  tier: e.target.value as
                    | "Associate Distributor"
                    | "Regional Sub-Hub"
                    | "Retail Partner"
                    | "Merchant Business",
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
            >
              <option value="Associate Distributor">Associate Distributor</option>
              <option value="Regional Sub-Hub">Regional Sub-Hub</option>
              <option value="Retail Partner">Retail Partner</option>
              <option value="Merchant Business">Merchant Business</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Sponsor Placement in Tree
            </label>
            <select
              value={form.sponsorId}
              onChange={(e) => setForm({ ...form, sponsorId: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
            >
              {allNodes.map((n) => (
                <option key={n.id} value={n.id}>
                  L{n.level} · {n.name} ({n.code})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={createReferral.isPending}
            className="px-4 py-2 rounded-xl bg-[#004AC6] hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
          >
            {createReferral.isPending ? "Sending..." : "Send Invitation"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function PayoutRequestModal({
  open,
  onClose,
  availableBalance,
}: {
  open: boolean;
  onClose: () => void;
  availableBalance: number;
}) {
  const requestPayout = useRequestPayoutMutation();
  const [amount, setAmount] = useState(10000);
  const [remarks, setRemarks] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = payoutRequestSchema.safeParse({ amount, remarks });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Invalid amount");
      return;
    }
    if (parsed.data.amount > availableBalance) {
      setError(`Amount exceeds available balance (${formatCurrency(availableBalance)})`);
      return;
    }
    setError("");
    await requestPayout.mutateAsync(parsed.data);
    setRemarks("");
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Request Bank Payout"
      subtitle={`Withdrawable Wallet Balance: ${formatCurrency(availableBalance)}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
            Withdrawal Amount (INR)
          </label>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value))}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-extrabold"
          />
          {error && <p className="text-[11px] text-rose-600 mt-1">{error}</p>}
        </div>

        <div className="flex gap-2">
          {[5000, 15000, 25000, 50000].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setAmount(preset)}
              className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 text-[11px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              {formatCurrency(preset)}
            </button>
          ))}
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
            Remarks (Optional)
          </label>
          <input
            type="text"
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="e.g. Monthly warehouse settlement"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={requestPayout.isPending}
            className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
          >
            {requestPayout.isPending ? "Submitting..." : "Initiate NEFT Payout"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
