import baseApi from "./baseApi";

export interface PublicProductCategory {
  _id: string;
  name: string;
  tax?: number;
}

export interface DistributorRecommendationSettings {
  enabled: boolean;
  commissionType: "PERCENTAGE" | "FIXED";
  commissionValue: number;
}

export interface DistributorStockResaleSettings {
  enabled: boolean;
  distributorPurchasePrice: number;
  minimumPurchaseQuantity: number;
  maximumPurchaseQuantity: number;
}

export interface ProductDistributorSettings {
  recommendation?: DistributorRecommendationSettings;
  stockResale?: DistributorStockResaleSettings;
}

export interface PublicProduct {
  _id: string;
  name: string;
  slug?: string;
  sku?: string;
  price?: number;
  sellingPrice?: number;
  compareAtPrice?: number;
  discountPrice?: number;
  stock?: number;
  lowStockThreshold?: number;
  category?: PublicProductCategory | string;
  vendor?: { _id?: string; storeName?: string } | string;
  business?: { _id?: string; businessName?: string } | string;
  images?: Array<{ url?: string } | string>;
  image?: string;
  rating?: number;
  numReviews?: number;
  shortDescription?: string;
  distributorSettings?: ProductDistributorSettings;
}

export interface PublicProductsResponse {
  success?: boolean;
  products: PublicProduct[];
  total: number;
  page: number;
  pages: number;
}

export interface PublicProductsQuery {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  sortBy?: string;
  availability?: string;
  minPrice?: number;
  maxPrice?: number;
  distributorEligible?: boolean;
  distributorChannel?: "recommendation" | "stockResale";
}

export const fetchPublicProducts = async (
  params: PublicProductsQuery,
  signal?: AbortSignal,
): Promise<PublicProductsResponse> => {
  const res = await baseApi.get<PublicProductsResponse>("/products/public", {
    params,
    signal,
  });
  return res.data;
};

export const fetchPublicCategories = async (): Promise<PublicProductCategory[]> => {
  const res = await baseApi.get<{
    data?: PublicProductCategory[];
    categories?: PublicProductCategory[];
  }>("/categories", {
    params: { status: "active", limit: 100 },
  });
  const raw = res.data?.data || res.data?.categories || res.data;
  return Array.isArray(raw) ? raw : [];
};
