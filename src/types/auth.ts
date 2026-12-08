export interface UserProfile {
  id?: string;
  _id?: string;
  name?: string;
  email?: string;
  phone?: string;
  role?: string;
  avatar?: string;
  distributorId?: string;
  referralCode?: string;
  rank?: string;
  businessName?: string;
  tradeName?: string;
  status?: string;
  isActive?: boolean;
  accountStatus?: string;
  registrationStatus?: "DRAFT" | "SUBMITTED" | "UNDER_REVIEW" | "APPROVED" | "REJECTED" | string;
  kycStatus?: "NOT_SUBMITTED" | "PENDING" | "UNDER_REVIEW" | "VERIFIED" | "REJECTED" | "verified" | "pending" | "in_review" | "rejected" | string;
  level?: number;
  welcomeDetails?: {
    welcomeTitle?: string;
    welcomeMessage?: string;
    welcomeSentAt?: string;
    approvalWelcomeSentAt?: string;
  };
  permissions?: string[];
  specialPermissions?: string[];
  distributorProfile?: {
    warehouseName?: string;
    warehouseCode?: string;
    warehouseLocation?: string;
    gstin?: string;
    contactNumber?: string;
    address?: string;
    city?: string;
    state?: string;
    pincode?: string;
    region?: string;
    tier?: string;
  };
  businessProfile?: {
    legal_business_name?: string;
    trade_name?: string;
    businessName?: string;
    phone?: string;
    email?: string;
    kycStatus?: string;
  };
}

export interface AuthState {
  user: UserProfile | null;
  token: string | null;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
  permissions: string[];
}

export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface LoginResponse {
  token: string;
  user?: UserProfile;
  role?: string;
  permissions?: (string | { name?: string; key?: string })[];
  specialPermissions?: (string | { name?: string; key?: string })[];
  message?: string;
}
