import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpDown,
  Boxes,
  Check,
  Copy,
  ExternalLink,
  Globe,
  IndianRupee,
  Link2,
  MousePointerClick,
  PackageCheck,
  QrCode,
  ShieldCheck,
  ShoppingCart,
  Tag,
  TrendingUp,
  Warehouse,
} from "lucide-react";
import toast from "react-hot-toast";

import StatusBadge from "../../components/common/StatusBadge";
import { StockAdjustmentModal } from "../../components/modals/InventoryModals";
import {
  useInventoryQuery,
  useLockInventoryQuery,
  useOrdersQuery,
} from "../../hooks/queries/useDistributorQueries";
import { useAppSelector } from "../../redux/store";
import { formatCurrency, formatNumber } from "../../utils/formatters";
import { buildStudioProductLink } from "../../utils/studioLinks";

const CHANNEL_PRESETS = [
  { id: "distributor_portal", label: "Direct Store Link" },
  { id: "whatsapp_catalog", label: "WhatsApp Share" },
  { id: "instagram_story", label: "Instagram Bio" },
  { id: "retail_counter_qr", label: "Retail Standee QR" },
];

export default function ProductInventoryDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAppSelector((state) => state.auth);
  const { data: lockData, isLoading: lockLoading } = useLockInventoryQuery({ limit: 100 });
  const { data: inventory = [], isLoading: invLoading } = useInventoryQuery();
  const { data: orders = [] } = useOrdersQuery();
  const isLoading = lockLoading && invLoading;

  const [channel, setChannel] = useState("distributor_portal");
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [showQrPanel, setShowQrPanel] = useState(true);
  const [adjustOpen, setAdjustOpen] = useState(false);

  const lockRecord = useMemo(
    () =>
      (lockData?.records || []).find(
        (rec) => rec._id === id || rec.product === id || rec.referenceId === id,
      ) || null,
    [lockData, id],
  );

  const product = useMemo(() => {
    if (lockRecord) {
      return {
        id: lockRecord.product,
        sku: lockRecord.sku || lockRecord.referenceId,
        name: lockRecord.productName,
        category: lockRecord.businessName || "Locked Stock",
        warehouse: lockRecord.referenceId,
        batchNumber: lockRecord.referenceId,
        inStock: lockRecord.lockedQuantity,
        reserved: Math.max(0, lockRecord.lockedQuantity - lockRecord.remainingQuantity),
        threshold: 5,
        unitPrice: lockRecord.distributorResalePrice,
        mrp: lockRecord.sellingPrice || lockRecord.costPrice || lockRecord.distributorResalePrice,
        lastRestocked: lockRecord.lockDate,
        status:
          lockRecord.remainingQuantity <= 0
            ? ("Out of Stock" as const)
            : lockRecord.remainingQuantity <= 5
              ? ("Low Stock" as const)
              : ("In Stock" as const),
      };
    }
    return inventory.find((item) => item.id === id) || null;
  }, [lockRecord, inventory, id]);

  const linkMeta = useMemo(() => {
    if (!product) return null;
    return buildStudioProductLink(product, user, channel);
  }, [product, user, channel]);

  const relatedOrders = useMemo(() => {
    if (!product) return [];
    return orders.filter(
      (ord) =>
        ord.items?.some((line) => line.sku === product.sku) ||
        ord.notes?.toLowerCase().includes(product.sku.toLowerCase()),
    );
  }, [orders, product]);

  // Deterministic 7x7 QR visual pattern derived from attribution token
  const qrCells = useMemo(() => {
    const seedStr = linkMeta?.attributionToken || "ILUMAA";
    const cells: boolean[] = [];
    for (let i = 0; i < 49; i += 1) {
      const ch = seedStr.charCodeAt(i % seedStr.length);
      const isCorner =
        (i < 3 || (i >= 7 && i < 10) || (i >= 14 && i < 17)) ||
        (i % 7 >= 4 && Math.floor(i / 7) < 3) ||
        (i % 7 < 3 && Math.floor(i / 7) >= 4);
      cells.push(isCorner || ((ch + i * 7) % 3 !== 0));
    }
    return cells;
  }, [linkMeta]);

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard?.writeText(text);
    toast.success(`${label} copied`);
    if (label === "Studio product URL") {
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 1800);
    }
  };

  if (isLoading) {
    return (
      <div className="p-8 text-center text-sm font-semibold text-slate-500">
        Loading inventory product details...
      </div>
    );
  }

  if (!product || !linkMeta) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 mx-auto flex items-center justify-center text-slate-500">
          <Boxes size={22} />
        </div>
        <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
          Inventory SKU Not Found
        </h2>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          This product record does not exist or may have been archived to the Recycle Bin.
        </p>
        <button
          type="button"
          onClick={() => navigate("/lock-inventory")}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#004AC6] text-white text-xs font-bold cursor-pointer"
        >
          <ArrowLeft size={14} /> Back to Lock Inventory
        </button>
      </div>
    );
  }

  const stockRatio = Math.min(
    100,
    Math.round((product.inStock / Math.max(product.threshold * 3, 1)) * 100),
  );
  const netAvailable = Math.max(0, product.inStock - product.reserved);
  const marginRupees = Math.max(0, product.mrp - product.unitPrice);

  return (
    <div className="space-y-6 pb-8">
      {/* Top Navigation & Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs">
        <div className="flex items-start gap-3.5">
          <button
            type="button"
            onClick={() => navigate("/lock-inventory")}
            className="mt-0.5 p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            title="Back to Lock Inventory"
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-md font-mono text-[11px] font-extrabold bg-blue-50 dark:bg-blue-950/60 text-[#004AC6] dark:text-blue-400 border border-blue-200 dark:border-blue-900">
                {product.sku}
              </span>
              <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                {product.category}
              </span>
              <StatusBadge status={product.status} />
            </div>
            <h1 className="text-xl font-black text-slate-900 dark:text-white mt-1.5">
              {product.name}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Warehouse: <strong className="text-slate-700 dark:text-slate-300">{product.warehouse}</strong> · Batch{" "}
              <span className="font-mono">{product.batchNumber}</span> · HSN{" "}
              <span className="font-mono">{linkMeta.hsnCode}</span> ({linkMeta.gstPct}% GST)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleCopy(linkMeta.url, "Studio product URL")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 text-xs font-bold cursor-pointer"
          >
            {copiedUrl ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
            <span>{copiedUrl ? "Copied URL" : "Copy Studio Link"}</span>
          </button>
          <a
            href={linkMeta.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 text-xs font-bold"
          >
            <ExternalLink size={14} />
            <span>Open on Studio</span>
          </a>
          <button
            type="button"
            onClick={() => setAdjustOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#004AC6] hover:bg-blue-700 text-white text-xs font-bold shadow-sm cursor-pointer"
          >
            <ArrowUpDown size={14} />
            <span>Adjust Stock</span>
          </button>
        </div>
      </div>

      {/* Unique studio.localhost Product Referral URL Card */}
      <div className="bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 rounded-2xl border border-slate-800 p-6 text-white shadow-lg">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-center">
          <div className="xl:col-span-9 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-200 text-[11px] font-bold">
                <Globe size={12} />
                Studio Storefront Referral URL
              </span>
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-[11px] font-mono font-bold">
                Track ID: {linkMeta.attributionToken}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-white/10 text-slate-200 text-[11px] font-mono">
                Dist: {linkMeta.distributorId} · Ref: {linkMeta.referralCode}
              </span>
            </div>

            <div>
              <h2 className="text-base font-extrabold">
                Unique Attributed Link for {product.name}
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                Every Studio customer checkout via this URL automatically credits PV ({linkMeta.pvPerUnit} PV/unit) & wholesale override commission to{" "}
                <span className="font-bold text-white">{user?.name || "Aarav Mehta"} ({linkMeta.distributorId})</span>.
              </p>
            </div>

            {/* Channel Selector */}
            <div className="flex flex-wrap items-center gap-1.5">
              {CHANNEL_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setChannel(preset.id)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                    channel === preset.id
                      ? "bg-white text-slate-900 shadow-xs"
                      : "bg-white/10 text-slate-200 hover:bg-white/20"
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {/* Full URL Box */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 bg-slate-950/70 border border-white/15 rounded-xl p-2.5">
              <div className="flex items-center gap-2 min-w-0 flex-1 px-2">
                <Link2 size={14} className="text-blue-400 shrink-0" />
                <code className="text-xs font-mono text-blue-100 truncate select-all">
                  {linkMeta.url}
                </code>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopy(linkMeta.url, "Studio product URL")}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer"
                >
                  <Copy size={13} />
                  <span>Copy URL</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowQrPanel((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold cursor-pointer"
                >
                  <QrCode size={13} />
                  <span>{showQrPanel ? "Hide QR" : "Show QR"}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Inline Deterministic Attribution QR Card */}
          {showQrPanel && (
            <div className="xl:col-span-3 flex flex-col items-center justify-center rounded-2xl bg-white p-4 text-slate-900 shadow-md">
              <div className="grid grid-cols-7 gap-1 p-2.5 rounded-xl border-2 border-slate-900 bg-white">
                {qrCells.map((filled, idx) => (
                  <div
                    key={idx}
                    className={`w-3.5 h-3.5 rounded-[2px] ${
                      filled ? "bg-slate-900" : "bg-transparent"
                    }`}
                  />
                ))}
              </div>
              <p className="mt-2.5 text-[11px] font-mono font-extrabold text-slate-900">
                {linkMeta.attributionToken}
              </p>
              <p className="text-[10px] text-slate-500 text-center">
                Scan to open on studio.localhost
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Telemetry & Pricing KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>Studio Link Clicks</span>
            <MousePointerClick size={15} className="text-blue-600" />
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-white mt-1.5">
            {formatNumber(linkMeta.clicks)}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {formatNumber(linkMeta.views)} total product views
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>Attributed Conversions</span>
            <TrendingUp size={15} className="text-emerald-600" />
          </div>
          <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1.5">
            {linkMeta.conversions} Orders
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {formatCurrency(linkMeta.revenueAttributed)} attributed GMV
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>Available Warehouse Units</span>
            <PackageCheck size={15} className="text-indigo-600" />
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-white mt-1.5">
            {formatNumber(product.inStock)}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {netAvailable} net free · {product.reserved} reserved
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>Distributor Margin & PV</span>
            <IndianRupee size={15} className="text-amber-600" />
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-white mt-1.5">
            {linkMeta.marginPct}% Margin
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            +{formatCurrency(marginRupees)}/unit · {linkMeta.pvPerUnit} PV pts
          </p>
        </div>
      </div>

      {/* Detailed Breakdown Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Warehouse & Stock Control */}
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Warehouse size={16} className="text-[#004AC6]" />
              Warehouse & Batch Specification
            </h3>
            <span className="text-[11px] font-semibold text-slate-400">
              Restocked {product.lastRestocked}
            </span>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs font-bold">
              <span className="text-slate-500">Stock vs Safety Buffer</span>
              <span className="text-slate-800 dark:text-slate-200">
                {product.inStock} / {product.threshold} min threshold
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                style={{ width: `${stockRatio}%` }}
                className={`h-full rounded-full ${
                  product.status === "In Stock"
                    ? "bg-emerald-500"
                    : product.status === "Low Stock"
                      ? "bg-amber-500"
                      : "bg-rose-500"
                }`}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs pt-2">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-100 dark:border-slate-800">
              <p className="text-[10px] font-bold uppercase text-slate-400">Assigned Hub</p>
              <p className="font-bold text-slate-900 dark:text-white mt-0.5">{product.warehouse}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-100 dark:border-slate-800">
              <p className="text-[10px] font-bold uppercase text-slate-400">Batch Lot Number</p>
              <p className="font-mono font-bold text-slate-900 dark:text-white mt-0.5">{product.batchNumber}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-100 dark:border-slate-800">
              <p className="text-[10px] font-bold uppercase text-slate-400">HSN & GST Slab</p>
              <p className="font-mono font-bold text-slate-900 dark:text-white mt-0.5">
                {linkMeta.hsnCode} · {linkMeta.gstPct}%
              </p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-100 dark:border-slate-800">
              <p className="text-[10px] font-bold uppercase text-slate-400">Stock Valuation</p>
              <p className="font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                {formatCurrency(product.inStock * product.unitPrice)}
              </p>
            </div>
          </div>
        </div>

        {/* B2B Pricing Slabs & Attribution Parameters */}
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Tag size={16} className="text-indigo-600" />
              Commercial Pricing & Attribution Slabs
            </h3>
            <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
              MOQ: {linkMeta.moq} units
            </span>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/80 text-[10px] uppercase font-bold text-slate-500">
                <tr>
                  <th className="px-3.5 py-2.5">Volume Slab</th>
                  <th className="px-3.5 py-2.5">Wholesale Rate</th>
                  <th className="px-3.5 py-2.5">Retail MRP</th>
                  <th className="px-3.5 py-2.5">PV / Unit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                <tr>
                  <td className="px-3.5 py-2.5 font-bold">1 – 24 units</td>
                  <td className="px-3.5 py-2.5 font-extrabold text-slate-900 dark:text-white">
                    {formatCurrency(product.unitPrice)}
                  </td>
                  <td className="px-3.5 py-2.5 text-slate-500">{formatCurrency(product.mrp)}</td>
                  <td className="px-3.5 py-2.5 font-bold text-blue-600">{linkMeta.pvPerUnit} PV</td>
                </tr>
                <tr>
                  <td className="px-3.5 py-2.5 font-bold">25 – 99 units (-5%)</td>
                  <td className="px-3.5 py-2.5 font-extrabold text-slate-900 dark:text-white">
                    {formatCurrency(Math.round(product.unitPrice * 0.95))}
                  </td>
                  <td className="px-3.5 py-2.5 text-slate-500">{formatCurrency(product.mrp)}</td>
                  <td className="px-3.5 py-2.5 font-bold text-blue-600">{linkMeta.pvPerUnit} PV</td>
                </tr>
                <tr>
                  <td className="px-3.5 py-2.5 font-bold">100+ Bulk Hub (-10%)</td>
                  <td className="px-3.5 py-2.5 font-extrabold text-emerald-600">
                    {formatCurrency(Math.round(product.unitPrice * 0.9))}
                  </td>
                  <td className="px-3.5 py-2.5 text-slate-500">{formatCurrency(product.mrp)}</td>
                  <td className="px-3.5 py-2.5 font-bold text-blue-600">{linkMeta.pvPerUnit + 5} PV</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/60 p-3 flex items-start gap-2.5 text-xs">
            <ShieldCheck size={16} className="text-[#004AC6] dark:text-blue-400 shrink-0 mt-0.5" />
            <div className="text-slate-600 dark:text-slate-300">
              <strong className="text-slate-900 dark:text-white">Active SuperAdmin Tracking:</strong> This SKU URL & attribution code (<span className="font-mono font-bold">{linkMeta.attributionToken}</span>) is monitored in SuperAdmin for instant order settlement.
            </div>
          </div>
        </div>
      </div>

      {/* Dispatches & Orders Containing This SKU */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <ShoppingCart size={16} className="text-emerald-600" />
            Recent Dispatch Orders Containing {product.sku}
          </h3>
          <button
            type="button"
            onClick={() => navigate("/orders")}
            className="text-xs font-bold text-[#004AC6] hover:underline cursor-pointer"
          >
            View All Orders
          </button>
        </div>

        {relatedOrders.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-6 text-center text-xs text-slate-500">
            No recent dispatch line items mapped to <span className="font-mono font-bold">{product.sku}</span> yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-[10px] uppercase font-bold text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Order #</th>
                  <th className="px-4 py-2.5">Retailer / Partner</th>
                  <th className="px-4 py-2.5">Date</th>
                  <th className="px-4 py-2.5">SKU Qty</th>
                  <th className="px-4 py-2.5">Order Total</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {relatedOrders.map((ord) => {
                  const skuLine = ord.items?.find((l) => l.sku === product.sku);
                  return (
                    <tr key={ord.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-mono font-bold text-[#004AC6] dark:text-blue-400">
                        {ord.orderNumber}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                        {ord.retailer} · <span className="text-slate-400">{ord.city}</span>
                      </td>
                      <td className="px-4 py-3 text-slate-500">{ord.date}</td>
                      <td className="px-4 py-3 font-bold">
                        {skuLine ? `${skuLine.quantity} units` : `${ord.itemsCount} items`}
                      </td>
                      <td className="px-4 py-3 font-extrabold text-slate-900 dark:text-white">
                        {formatCurrency(ord.totalAmount)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={ord.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Unused icons safeguard - remove unused BarChart3 / Layers / Sparkles */}
      <StockAdjustmentModal
        item={adjustOpen ? product : null}
        onClose={() => setAdjustOpen(false)}
      />
    </div>
  );
}
