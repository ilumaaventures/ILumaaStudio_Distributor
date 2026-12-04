import { readDistributorDb, writeDistributorDb } from "../api/distributorDb";

export const ONBOARDING_APPS_KEY = "ilumaa_distributor_onboarding_apps_v1";

export interface SponsorProfile {
  referralCode: string;
  distributorId: string;
  name: string;
  businessName: string;
  rank: string;
  zone: string;
  city: string;
  warehouseCode: string;
  overrideBracket: string;
}

export const VERIFIED_SPONSORS: SponsorProfile[] = [
  {
    referralCode: "ILM-AARAV-001",
    distributorId: "DIST-001",
    name: "Aarav Mehta",
    businessName: "ILumaa Central Distribution Hub",
    rank: "Platinum Master",
    zone: "North",
    city: "New Delhi",
    warehouseCode: "HUB-DEL-01",
    overrideBracket: "18% Direct · L0 National Hub",
  },
  {
    referralCode: "ILM-PRIYA-101",
    distributorId: "DIST-101",
    name: "Priya Nair",
    businessName: "South Coastal Hub Pvt Ltd",
    rank: "Gold Regional Lead",
    zone: "South",
    city: "Bengaluru",
    warehouseCode: "HUB-BLR-01",
    overrideBracket: "7% Level-1 · South Zone Hub",
  },
  {
    referralCode: "ILM-VIKRAM-102",
    distributorId: "DIST-102",
    name: "Vikram Rao",
    businessName: "Deccan Wholesale Depot",
    rank: "Gold Regional Lead",
    zone: "West",
    city: "Mumbai",
    warehouseCode: "HUB-BOM-01",
    overrideBracket: "7% Level-1 · West Zone Hub",
  },
  {
    referralCode: "ILM-RIYA-104",
    distributorId: "DIST-104",
    name: "Riya Sharma",
    businessName: "Awadh Luxe Trade Co",
    rank: "Gold Regional Lead",
    zone: "North",
    city: "Lucknow",
    warehouseCode: "HUB-LKO-01",
    overrideBracket: "7% Level-1 · UP Corridor",
  },
  {
    referralCode: "ILM-ANANYA-103",
    distributorId: "DIST-103",
    name: "Ananya Sen",
    businessName: "Bengal Artisans Exchange",
    rank: "Gold Regional Lead",
    zone: "East",
    city: "Kolkata",
    warehouseCode: "HUB-CCU-01",
    overrideBracket: "7% Level-1 · East Zone Hub",
  },
];

export function lookupSponsorByCode(code: string): SponsorProfile | null {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return null;
  const matched = VERIFIED_SPONSORS.find(
    (s) =>
      s.referralCode.toUpperCase() === normalized ||
      s.distributorId.toUpperCase() === normalized,
  );
  if (matched) return matched;

  if (/^ILM-[A-Z0-9]{3,}-\d{2,4}$/.test(normalized)) {
    return {
      referralCode: normalized,
      distributorId: `DIST-${normalized.split("-").pop() || "209"}`,
      name: "Verified ILUMAA Partner",
      businessName: "Regional Authorized Hub",
      rank: "Gold Regional Lead",
      zone: "North",
      city: "Jaipur",
      warehouseCode: "HUB-JAI-02",
      overrideBracket: "7% Authorized Sponsor",
    };
  }
  return null;
}

export interface TerritoryAvailabilityResult {
  serviceable: boolean;
  pincode: string;
  zone: "North" | "South" | "West" | "East" | "Central";
  nearestHub: string;
  openSlots: number;
  maxSlots: number;
  etaDays: string;
  tierEligible: string;
  message: string;
}

export function checkTerritoryAvailability(
  pincode: string,
  tier: string,
): TerritoryAvailabilityResult {
  const clean = pincode.replace(/\D/g, "").slice(0, 6);
  const first = clean[0] || "1";

  const zoneMap: Record<
    string,
    {
      zone: TerritoryAvailabilityResult["zone"];
      hub: string;
      eta: string;
      open: number;
    }
  > = {
    "1": { zone: "North", hub: "ILumaa Central Hub - Delhi (HUB-DEL-01)", eta: "24 Hours", open: 4 },
    "2": { zone: "North", hub: "UP Corridor Hub - Lucknow (HUB-LKO-01)", eta: "24–48 Hours", open: 5 },
    "3": { zone: "West", hub: "Gujarat Supply Depot - Ahmedabad (HUB-AMD-01)", eta: "48 Hours", open: 3 },
    "4": { zone: "West", hub: "West Distribution Depot - Mumbai (HUB-BOM-01)", eta: "24 Hours", open: 2 },
    "5": { zone: "South", hub: "South Fulfillment Node - Bengaluru (HUB-BLR-01)", eta: "24 Hours", open: 4 },
    "6": { zone: "South", hub: "Southern Metro Depot - Chennai (HUB-MAA-01)", eta: "48 Hours", open: 3 },
    "7": { zone: "East", hub: "East Zone Command Hub - Kolkata (HUB-CCU-01)", eta: "48 Hours", open: 5 },
    "8": { zone: "East", hub: "East Zone Command Hub - Kolkata (HUB-CCU-01)", eta: "48–72 Hours", open: 6 },
    "9": { zone: "Central", hub: "Central India Logistics Hub - Indore (HUB-IDR-01)", eta: "48 Hours", open: 4 },
  };

  const entry = zoneMap[first] || zoneMap["1"];
  const isBlockedPin = clean === "000000" || clean.length !== 6;

  return {
    serviceable: !isBlockedPin,
    pincode: clean,
    zone: entry.zone,
    nearestHub: entry.hub,
    openSlots: isBlockedPin ? 0 : entry.open,
    maxSlots: 8,
    etaDays: entry.eta,
    tierEligible: tier,
    message: isBlockedPin
      ? "Enter a valid 6-digit Indian PIN code to check distributor slot availability."
      : `${entry.open} distributor franchise slots open in PIN ${clean} (${entry.zone} Zone). Eligible for ${tier}.`,
  };
}

export interface OnboardingApplication {
  id: string;
  submittedAt: string;
  onboardingMode: "referral" | "direct";
  referralCode?: string;
  sponsorId?: string;
  sponsorName?: string;
  fullName: string;
  email: string;
  phone: string;
  phoneVerified: boolean;
  businessName: string;
  entityType: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  zone: string;
  assignedHub: string;
  targetTier: string;
  starterInvestment: number;
  kyc: {
    panNumber: string;
    panVerified: boolean;
    aadhaarLast4: string;
    aadhaarVerified: boolean;
    gstExempt: boolean;
    gstin: string;
    gstVerified: boolean;
    bankHolderName: string;
    bankAccountMasked: string;
    ifscCode: string;
    bankVerified: boolean;
    documents: {
      panDocName: string;
      gstDocName: string;
      chequeDocName: string;
      warehousePhotoName: string;
    };
  };
  applicationStatus: "KYC Verification In Review" | "Approved" | "Pending Assignment";
}

export function loadOnboardingApplications(): OnboardingApplication[] {
  try {
    const raw = localStorage.getItem(ONBOARDING_APPS_KEY);
    return raw ? (JSON.parse(raw) as OnboardingApplication[]) : [];
  } catch {
    return [];
  }
}

export function submitOnboardingApplication(
  payload: Omit<OnboardingApplication, "id" | "submittedAt" | "applicationStatus">,
): OnboardingApplication {
  const created: OnboardingApplication = {
    ...payload,
    id: `APP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 8999)}`,
    submittedAt: new Date().toISOString().slice(0, 16).replace("T", " "),
    applicationStatus:
      payload.onboardingMode === "referral"
        ? "KYC Verification In Review"
        : "Pending Assignment",
  };

  try {
    const existing = loadOnboardingApplications();
    localStorage.setItem(ONBOARDING_APPS_KEY, JSON.stringify([created, ...existing]));
  } catch {
    // ignore storage errors
  }

  // If joined with a referral, also log it into distributor referrals DB so /referrals sees it
  if (created.onboardingMode === "referral" && created.referralCode) {
    try {
      const db = readDistributorDb();
      db.referrals = [
        {
          id: `ref-${Date.now()}`,
          code: `${created.referralCode}-${Math.floor(10 + Math.random() * 89)}`,
          inviteeName: `${created.fullName} (${created.businessName})`,
          inviteeEmail: created.email,
          inviteePhone: created.phone,
          city: `${created.city}, ${created.state}`,
          sentAt: created.submittedAt.slice(0, 10),
          status: "Registered",
          commissionEarned: 0,
          tier: created.targetTier,
          sponsorId: created.sponsorId,
          sponsorName: created.sponsorName,
        },
        ...db.referrals,
      ];
      writeDistributorDb(db);
    } catch {
      // ignore fallback errors
    }
  }

  return created;
}
