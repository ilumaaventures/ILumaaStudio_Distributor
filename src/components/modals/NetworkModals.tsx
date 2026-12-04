import { useState } from "react";
import Modal from "../common/Modal";
import { addNetworkPartnerSchema } from "../../schemas/distributorSchemas";
import {
  useAddNetworkPartnerMutation,
  useNetworkTreeQuery,
} from "../../hooks/queries/useDistributorQueries";
import { flattenNetworkTree, getLevelTheme } from "../../utils/networkEngine";

interface AddNetworkPartnerModalProps {
  open: boolean;
  onClose: () => void;
  defaultSponsorId?: string;
}

export function AddNetworkPartnerModal({
  open,
  onClose,
  defaultSponsorId,
}: AddNetworkPartnerModalProps) {
  const { data: rootTree } = useNetworkTreeQuery();
  const addPartner = useAddNetworkPartnerMutation();

  const allNodes = rootTree ? flattenNetworkTree(rootTree) : [];

  const [sponsorOverride, setSponsorOverride] = useState<string | null>(null);
  const effectiveSponsorId = sponsorOverride ?? defaultSponsorId ?? rootTree?.id ?? "node-root";

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    city: "",
    tier: "Associate Distributor" as
      | "Regional Lead"
      | "Sub-Hub Partner"
      | "Associate Distributor",
    initialVolume: 35000,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const selectedSponsor = allNodes.find((n) => n.id === effectiveSponsorId);
  const nextLevel = selectedSponsor ? selectedSponsor.level + 1 : 1;
  const nextTheme = getLevelTheme(nextLevel);

  const handleClose = () => {
    setSponsorOverride(null);
    setErrors({});
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = addNetworkPartnerSchema.safeParse({
      ...form,
      sponsorId: effectiveSponsorId,
    });
    if (!parsed.success) {
      const nextErr: Record<string, string> = {};
      parsed.error.issues.forEach((iss) => {
        nextErr[String(iss.path[0] || "form")] = iss.message;
      });
      setErrors(nextErr);
      return;
    }

    setErrors({});
    await addPartner.mutateAsync(parsed.data);
    setSponsorOverride(null);
    setForm({
      name: "",
      email: "",
      phone: "",
      city: "",
      tier: "Associate Distributor",
      initialVolume: 35000,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Place New Partner in Genealogy Tree"
      subtitle="Attach a sub-distributor directly under any upline sponsor node"
      maxWidthClass="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
            Upline Sponsor Node *
          </label>
          <select
            value={effectiveSponsorId}
            onChange={(e) => setSponsorOverride(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
          >
            {allNodes.map((n) => (
              <option key={n.id} value={n.id}>
                L{n.level} · {n.name} ({n.code}) — {n.city}
              </option>
            ))}
          </select>
          <div className="mt-2 flex items-center gap-2">
            <span className="text-[11px] text-slate-500">New partner placement:</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${nextTheme.badgeClasses}`}
            >
              {nextTheme.shortLabel} ({nextTheme.overrideRate}% Flow Rate)
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Partner Full Name *
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Ishaan Kapoor"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
            {errors.name && <p className="text-[11px] text-rose-600 mt-1">{errors.name}</p>}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Territory / City *
            </label>
            <input
              type="text"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              placeholder="e.g. Jaipur, RJ"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
            {errors.city && <p className="text-[11px] text-rose-600 mt-1">{errors.city}</p>}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Email Address *
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="partner@ilumaapartners.in"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
            {errors.email && <p className="text-[11px] text-rose-600 mt-1">{errors.email}</p>}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Phone Number *
            </label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+91 98765 43210"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
            {errors.phone && <p className="text-[11px] text-rose-600 mt-1">{errors.phone}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Network Role / Tier
            </label>
            <select
              value={form.tier}
              onChange={(e) =>
                setForm({
                  ...form,
                  tier: e.target.value as
                    | "Regional Lead"
                    | "Sub-Hub Partner"
                    | "Associate Distributor",
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
            >
              <option value="Regional Lead">Regional Lead (Gold)</option>
              <option value="Sub-Hub Partner">Sub-Hub Partner (Silver)</option>
              <option value="Associate Distributor">Associate Distributor (Bronze)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Opening Personal Volume (₹)
            </label>
            <input
              type="number"
              min={0}
              step={1000}
              value={form.initialVolume}
              onChange={(e) =>
                setForm({ ...form, initialVolume: Number(e.target.value) })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={addPartner.isPending}
            className="px-5 py-2 rounded-xl bg-[#004AC6] hover:bg-blue-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            {addPartner.isPending ? "Placing Node..." : "Add to Network Tree"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
