import type { UserProfile } from "../types/auth";
import type { InventoryItem } from "../types/distributor";

const DEFAULT_STUDIO_URL = import.meta.env.PROD
  ? "https://studio.ilumaa.com"
  : "http://studio.localhost:5173";
const DEFAULT_DISTRIBUTOR_URL = import.meta.env.PROD
  ? "https://distributor.ilumaa.com"
  : "https://distributor.localhost:5173";

export function getStudioBaseUrl(): string {
  const configured = import.meta.env.VITE_STUDIO_URL as string | undefined;
  return (configured || DEFAULT_STUDIO_URL).replace(/\/+$/, "");
}

export function getDistributorBaseUrl(): string {
  const configured = import.meta.env.VITE_DISTRIBUTOR_URL as string | undefined;
  return (configured || DEFAULT_DISTRIBUTOR_URL).replace(/\/+$/, "");
}

function hashSeed(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function buildAttributionToken(
  product: Pick<InventoryItem, "id" | "sku">,
  distributorCode: string,
): string {
  const seed = hashSeed(`${distributorCode}:${product.id}:${product.sku}`);
  const hex = seed.toString(36).toUpperCase().padStart(6, "0").slice(0, 6);
  const skuTag = product.sku
    .replace(/[^A-Z0-9]/gi, "")
    .slice(-4)
    .toUpperCase();
  const distTag = distributorCode
    .replace(/[^A-Z0-9]/gi, "")
    .slice(-3)
    .toUpperCase();
  return `SLK-${distTag}-${skuTag}-${hex}`;
}

export interface StudioProductLinkMeta {
  url: string;
  shortDisplay: string;
  attributionToken: string;
  distributorId: string;
  referralCode: string;
  hubCode: string;
  clicks: number;
  views: number;
  conversions: number;
  revenueAttributed: number;
  marginPct: number;
  pvPerUnit: number;
  hsnCode: string;
  gstPct: number;
  moq: number;
}

export function buildStudioProductLink(
  product: InventoryItem,
  user?: UserProfile | null,
  channel = "distributor_portal",
): StudioProductLinkMeta {
  const distributorId = user?.distributorId || "DIST-001";
  const referralCode = user?.referralCode || "ILM-AARAV-001";
  const hubCode =
    user?.distributorProfile?.warehouseCode ||
    product.warehouse
      .split(" ")
      .map((w) => w[0])
      .join("")
      .toUpperCase()
      .slice(0, 6);

  const attributionToken = buildAttributionToken(product, distributorId);
  const baseUrl = getStudioBaseUrl();

  const productId = encodeURIComponent(product.id);
  const params = new URLSearchParams({
    distributorId,
    ref: referralCode,
    sku: product.sku,
    hub: hubCode,
    track: attributionToken,
    utm_source: channel,
  });

  const url = `${baseUrl}/product/${productId}/distributor-price/distributor-detail?${params.toString()}`;
  const hostDisplay = baseUrl.replace(/^https?:\/\//, "");
  const shortDisplay = `${hostDisplay}/product/${productId}/distributor-price/distributor-detail?distributorId=${distributorId}`;

  const seed = hashSeed(`${product.id}:${distributorId}`);
  const clicks = 140 + (seed % 460);
  const views = Math.round(clicks * 1.45);
  const conversions = Math.max(
    4,
    Math.round(clicks * (0.06 + (seed % 7) * 0.01)),
  );
  const revenueAttributed = conversions * product.unitPrice;
  const marginPct =
    product.mrp > 0
      ? Number(
          (((product.mrp - product.unitPrice) / product.mrp) * 100).toFixed(1),
        )
      : 22;
  const pvPerUnit = Math.max(10, Math.round(product.unitPrice * 0.65));

  const hsnMap: Record<string, { hsn: string; gst: number }> = {
    Skincare: { hsn: "33049910", gst: 18 },
    "Sun Care": { hsn: "33049990", gst: 18 },
    Cosmetics: { hsn: "33041000", gst: 18 },
    "Facial Oils": { hsn: "33019090", gst: 12 },
  };
  const tax = hsnMap[product.category] || { hsn: "33049900", gst: 18 };

  return {
    url,
    shortDisplay,
    attributionToken,
    distributorId,
    referralCode,
    hubCode,
    clicks,
    views,
    conversions,
    revenueAttributed,
    marginPct,
    pvPerUnit,
    hsnCode: tax.hsn,
    gstPct: tax.gst,
    moq: product.unitPrice >= 1500 ? 6 : 12,
  };
}

export function buildDistributorJoinUrl(referralCode?: string): string {
  const base = getDistributorBaseUrl();
  if (!referralCode?.trim()) {
    return `${base}/join`;
  }
  return `${base}/join?ref=${encodeURIComponent(referralCode.trim())}`;
}
