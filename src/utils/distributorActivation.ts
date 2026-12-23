import type { UserProfile } from "../types/auth";

/**
 * Returns true only when the distributor hub is ACTIVE and KYC-approved
 * to perform operational actions (Lock Inventory, Product Recommendations, Partner Referrals).
 */
export function isDistributorHubActive(
  user: UserProfile | null | undefined,
): boolean {
  if (!user) return false;
  const acct = String(user.accountStatus || user.status || "").toUpperCase();
  const kyc = String(user.kycStatus || "").toUpperCase();

  if (["SUSPENDED", "TERMINATED", "BLOCKED", "INACTIVE"].includes(acct)) {
    return false;
  }
  if (acct === "ACTIVE") {
    // If kycStatus is explicitly present and not verified/approved, require verification too
    if (kyc && !["VERIFIED", "APPROVED"].includes(kyc)) {
      return false;
    }
    return true;
  }
  return ["VERIFIED", "APPROVED"].includes(kyc);
}

export function getDistributorActivationMessage(
  user: UserProfile | null | undefined,
): string {
  const kyc = String(user?.kycStatus || "").toUpperCase();
  if (kyc === "UNDER_REVIEW") {
    return "Your KYC is currently under SuperAdmin review. Operations unlock once approved.";
  }
  if (kyc === "REJECTED") {
    return "Your KYC was rejected. Please re-submit KYC verification to activate operations.";
  }
  return "Complete your KYC verification and await SuperAdmin activation to perform this action.";
}
