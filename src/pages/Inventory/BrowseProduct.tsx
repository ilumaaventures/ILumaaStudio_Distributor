import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Link2,
  Loader2,
  Lock,
  Package,
  RefreshCw,
  RotateCcw,
  Search,
  Star,
  Store,
  Tag,
} from "lucide-react";
import toast from "react-hot-toast";
import { getMyDistributorProfileService } from "../../api/authApi";
import {
  fetchPublicCategories,
  fetchPublicProducts,
  type PublicProduct,
  type PublicProductCategory,
} from "../../api/productApi";
import { extractApiError } from "../../api/baseApi";
import { useAppSelector } from "../../redux/store";
import { useLockStockStore } from "../../stores/useLockStockStore";
import { getStudioBaseUrl } from "../../utils/studioLinks";
import { useMlmSummaryQuery } from "../../hooks/queries/useDistributorQueries";
import { networkApi } from "../../api/distributorApi";
import {
  getDistributorActivationMessage,
  isDistributorHubActive,
} from "../../utils/distributorActivation";

function calculatePoolShareBreakdown(
  amount: number,
  poolPct: number,
  allowedLevels: number,
  decayRatio = 0.8,
) {
  const L = Math.max(1, Math.floor(allowedLevels || 1));
  const r = Math.max(0.01, Math.min(1, decayRatio || 0.8));
  const poolAmount = (amount * poolPct) / 100;
  const weights: number[] = [];
  for (let i = 1; i <= L; i += 1) {
    weights.push(Math.pow(r, i - 1));
  }
  const sumW = weights.reduce((a, b) => a + b, 0) || 1;
  const level1Share = poolAmount * (weights[0] / sumW);
  const level1EffectivePct = amount > 0 ? (level1Share / amount) * 100 : 0;
  return {
    poolAmount,
    level1Share,
    level1EffectivePct,
    allowedLevels: L,
    decayRatio: r,
  };
}

const SORT_OPTIONS = [
  { value: "Featured", label: "Featured / Popularity" },
  { value: "Newest", label: "Newest Arrivals" },
  { value: "Price: Low to High", label: "Price: Low to High" },
  { value: "Price: High to Low", label: "Price: High to Low" },
  { value: "Highest Rated", label: "Highest Rated" },
];

const resolveProductImage = (product: PublicProduct): string => {
  if (typeof product.image === "string" && product.image.trim()) {
    return product.image;
  }
  const first = product.images?.[0];
  if (typeof first === "string" && first.trim()) return first;
  if (first && typeof first === "object" && typeof first.url === "string") {
    return first.url;
  }
  return "";
};

const resolveCategoryName = (product: PublicProduct): string => {
  if (product.category && typeof product.category === "object") {
    return product.category.name || "General";
  }
  if (typeof product.category === "string" && product.category.trim()) {
    return product.category;
  }
  return "General";
};

const resolveVendorName = (product: PublicProduct): string => {
  if (
    product.vendor &&
    typeof product.vendor === "object" &&
    product.vendor.storeName
  ) {
    return product.vendor.storeName;
  }
  if (
    product.business &&
    typeof product.business === "object" &&
    product.business.businessName
  ) {
    return product.business.businessName;
  }
  return "ILUMAA Studio";
};

const resolveSellingPrice = (product: PublicProduct): number => {
  const candidates = [
    product.discountPrice,
    product.sellingPrice,
    product.price,
  ];
  for (const val of candidates) {
    const num = Number(val);
    if (Number.isFinite(num) && num > 0) return num;
  }
  return 0;
};

export default function BrowseProduct() {
  const navigate = useNavigate();
  const { user } = useAppSelector((state) => state.auth);
  const {
    items: lockedItems,
    lockStockItem,
    setDrawerOpen: setLockDrawerOpen,
  } = useLockStockStore();
  const { data: mlmSummary } = useMlmSummaryQuery();

  const allowedPoolLevels =
    mlmSummary?.config?.allowedPoolLevels ||
    (mlmSummary?.config?.levelConfig?.enabled
      ? mlmSummary.config.levelConfig.maxLevels
      : mlmSummary?.config?.generationConfig?.enabled
        ? mlmSummary.config.generationConfig.maxGenerations
        : 1) ||
    1;
  const poolDecayRatio = mlmSummary?.config?.poolDecayRatio ?? 0.8;

  const [products, setProducts] = useState<PublicProduct[]>([]);
  const [categories, setCategories] = useState<PublicProductCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [liveProfile, setLiveProfile] = useState<Record<
    string,
    unknown
  > | null>(null);

  // Filters & Pagination
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [channelFilter, setChannelFilter] = useState<
    "all" | "recommendation" | "stockResale"
  >("all");
  const [availability, setAvailability] = useState("all");
  const [sortBy, setSortBy] = useState("Featured");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(12);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const studioBaseUrl = useMemo(() => getStudioBaseUrl(), []);

  // Load distributor's live profile to always use their stored referral code
  useEffect(() => {
    let active = true;
    getMyDistributorProfileService()
      .then((res) => {
        if (active && res?.distributor) {
          setLiveProfile(res.distributor);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const referralCode = String(
    liveProfile?.ownReferralCode ||
      liveProfile?.referralCode ||
      user?.referralCode ||
      "",
  ).trim();

  const distributorCode = String(
    liveProfile?.distributorCode ||
      liveProfile?.code ||
      user?.distributorId ||
      "",
  ).trim();

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Load categories once
  useEffect(() => {
    let active = true;
    fetchPublicCategories()
      .then((list) => {
        if (active) setCategories(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Load products from backend /products/public
  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    fetchPublicProducts(
      {
        page,
        limit,
        search: debouncedSearch || undefined,
        category: selectedCategory !== "all" ? selectedCategory : undefined,
        availability: availability !== "all" ? availability : undefined,
        sortBy,
        distributorEligible: true,
        distributorChannel: channelFilter !== "all" ? channelFilter : undefined,
      },
      controller.signal,
    )
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res?.products) ? res.products : [];
        const totalCount =
          typeof res?.total === "number" ? res.total : list.length;
        const pagesCount =
          typeof res?.pages === "number" && res.pages > 0
            ? res.pages
            : Math.max(1, Math.ceil(totalCount / limit));
        setProducts(list);
        setTotal(totalCount);
        setTotalPages(pagesCount);
        setError("");
      })
      .catch((err) => {
        if (!active || (err as { name?: string })?.name === "CanceledError")
          return;
        setError(
          extractApiError(err, "Failed to load Studio product catalog."),
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [
    page,
    limit,
    debouncedSearch,
    selectedCategory,
    channelFilter,
    availability,
    sortBy,
    reloadNonce,
  ]);

  const buildCustomerShareUrl = (product: PublicProduct): string => {
    const params = new URLSearchParams();
    if (referralCode) params.set("ref", referralCode);
    if (distributorCode) params.set("dist", distributorCode);
    const qs = params.toString();
    return `${studioBaseUrl}/products/${product._id}${qs ? `?${qs}` : ""}`;
  };

  const handleCopyLink = async (product: PublicProduct) => {
    if (!isDistributorHubActive(user)) {
      toast.error(getDistributorActivationMessage(user));
      navigate("/kyc");
      return;
    }
    const url = buildCustomerShareUrl(product);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(product._id);
      networkApi.recordRecommendationShare(product._id).catch(() => {});
      toast.success("Product recommendation link copied!");
      setTimeout(() => {
        setCopiedId((prev) => (prev === product._id ? null : prev));
      }, 2000);
    } catch {
      toast.error("Unable to copy link. Please try again.");
    }
  };

  const handleLockStock = (product: PublicProduct) => {
    if (!isDistributorHubActive(user)) {
      toast.error(getDistributorActivationMessage(user));
      navigate("/kyc");
      return;
    }
    const stockResale = product.distributorSettings?.stockResale;
    if (!stockResale?.enabled) {
      toast.error("Stock purchase is not enabled for this product.");
      return;
    }
    const stockQty = Number(product.stock ?? 0);
    if (stockQty <= 0) {
      toast.error("This product is currently out of stock.");
      return;
    }
    const sellingPrice = resolveSellingPrice(product);
    const distributorPrice =
      Number(stockResale.distributorPurchasePrice) > 0
        ? Number(stockResale.distributorPurchasePrice)
        : sellingPrice;
    const minQty = Math.max(
      1,
      Number(stockResale.minimumPurchaseQuantity) || 1,
    );
    const maxQty = Math.max(
      minQty,
      Number(stockResale.maximumPurchaseQuantity) || stockQty,
    );

    const result = lockStockItem(
      {
        productId: product._id,
        name: product.name,
        sku: product.sku || "",
        image: resolveProductImage(product),
        category: resolveCategoryName(product),
        vendor: resolveVendorName(product),
        unitPrice: distributorPrice,
        compareAtPrice:
          sellingPrice > distributorPrice ? sellingPrice : undefined,
        availableStock: stockQty,
        minQty,
        maxQty,
      },
      minQty,
    );
    if (result.capped) {
      toast.success(
        `Max available stock (${result.newQty}) locked for ${product.name}`,
      );
    } else {
      toast.success(
        `Locked ${result.newQty} unit(s) at ₹${distributorPrice.toLocaleString("en-IN")}/unit`,
      );
    }
    setLockDrawerOpen(true);
  };

  const handleResetFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setSelectedCategory("all");
    setChannelFilter("all");
    setAvailability("all");
    setSortBy("Featured");
    setPage(1);
    setLoading(true);
  };

  const pageNumbers = useMemo(() => {
    const pages: Array<number | "ellipsis"> = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i += 1) pages.push(i);
      return pages;
    }
    pages.push(1);
    if (page > 3) pages.push("ellipsis");
    const start = Math.max(2, page - 1);
    const end = Math.min(totalPages - 1, page + 1);
    for (let i = start; i <= end; i += 1) pages.push(i);
    if (page < totalPages - 2) pages.push("ellipsis");
    pages.push(totalPages);
    return pages;
  }, [page, totalPages]);

  const startItem = total === 0 ? 0 : (page - 1) * limit + 1;
  const endItem = Math.min(total, page * limit);

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-0.5">
            Browse Products
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Copy your attributed Studio product link to recommend products
            directly to customers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {referralCode && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 text-[11px] font-bold text-[#004AC6] dark:text-blue-400 font-mono">
              <Link2 size={13} />
              Profile Ref: {referralCode}
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setReloadNonce((n) => n + 1);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-2xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
          {/* Search */}
          <div className="lg:col-span-3 relative">
            <Search
              size={15}
              className="absolute left-3.5 top-2.5 text-slate-400"
            />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => {
                setLoading(true);
                setSearchInput(e.target.value);
              }}
              placeholder="Search product name, SKU, or brand..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 pl-9 pr-3.5 py-2 text-xs text-slate-900 dark:text-white outline-none focus:border-[#004AC6] focus:bg-white dark:focus:bg-slate-800 transition"
            />
          </div>

          {/* Category */}
          <div className="lg:col-span-2">
            <select
              aria-label="Filter by category"
              value={selectedCategory}
              onChange={(e) => {
                setLoading(true);
                setSelectedCategory(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none focus:border-[#004AC6] cursor-pointer"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {/* Channel Filter */}
          <div className="lg:col-span-2">
            <select
              aria-label="Filter by distributor program"
              value={channelFilter}
              onChange={(e) => {
                setLoading(true);
                setChannelFilter(
                  e.target.value as "all" | "recommendation" | "stockResale",
                );
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none focus:border-[#004AC6] cursor-pointer"
            >
              <option value="all">All Programs</option>
              <option value="recommendation">Recommendation</option>
              <option value="stockResale">Stock Purchase</option>
            </select>
          </div>

          {/* Availability */}
          <div className="lg:col-span-2">
            <select
              aria-label="Filter by stock availability"
              value={availability}
              onChange={(e) => {
                setLoading(true);
                setAvailability(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none focus:border-[#004AC6] cursor-pointer"
            >
              <option value="all">All Stock</option>
              <option value="in_stock">In Stock Only</option>
            </select>
          </div>

          {/* Sort */}
          <div className="lg:col-span-2">
            <select
              aria-label="Sort products"
              value={sortBy}
              onChange={(e) => {
                setLoading(true);
                setSortBy(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none focus:border-[#004AC6] cursor-pointer"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Reset */}
          <div className="lg:col-span-1 flex justify-end">
            <button
              type="button"
              onClick={handleResetFilters}
              title="Reset filters"
              className="w-full lg:w-auto inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              <RotateCcw size={13} />
              <span className="lg:hidden">Reset</span>
            </button>
          </div>
        </div>
      </div>

      {/* Detailed Row Cards List */}
      <div className="space-y-3">
        {loading ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-14 flex flex-col items-center justify-center gap-2 text-xs text-slate-500 shadow-2xs">
            <Loader2 size={22} className="animate-spin text-[#004AC6]" />
            <span>Loading live Studio products...</span>
          </div>
        ) : error ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-12 text-center space-y-3 shadow-2xs">
            <p className="text-sm font-bold text-rose-600">{error}</p>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setReloadNonce((n) => n + 1);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#004AC6] text-white text-xs font-bold cursor-pointer"
            >
              <RefreshCw size={13} /> Retry
            </button>
          </div>
        ) : products.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-14 text-center space-y-2 shadow-2xs">
            <Package size={28} className="mx-auto text-slate-300" />
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
              No matching products found
            </p>
            <p className="text-xs text-slate-500">
              Try clearing your search or switching category filters.
            </p>
          </div>
        ) : (
          products.map((product) => {
            const img = resolveProductImage(product);
            const categoryName = resolveCategoryName(product);
            const vendorName = resolveVendorName(product);
            const sellingPrice = resolveSellingPrice(product);
            const compareAt = Number(product.compareAtPrice || 0);
            const discountPct =
              compareAt > sellingPrice
                ? Math.round(((compareAt - sellingPrice) / compareAt) * 100)
                : 0;
            const stockQty = Number(product.stock ?? 0);
            const threshold = Number(product.lowStockThreshold ?? 5);
            const shareUrl = buildCustomerShareUrl(product);
            const isCopied = copiedId === product._id;
            const lockedEntry = lockedItems.find(
              (i) => i.productId === product._id,
            );
            const recSettings = product.distributorSettings?.recommendation;
            const stockResale = product.distributorSettings?.stockResale;
            const canRecommend = Boolean(recSettings?.enabled);
            const canStockPurchase = Boolean(stockResale?.enabled);
            const distributorPrice = Number(
              stockResale?.distributorPurchasePrice || 0,
            );

            return (
              <div
                key={product._id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-2xs hover:border-blue-300 dark:hover:border-blue-800 transition-all"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Left + Center: Thumbnail & Rich Product Details */}
                  <div className="flex flex-col sm:flex-row items-start gap-4 flex-1 min-w-0">
                    {/* Thumbnail */}
                    <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 overflow-hidden shrink-0 flex items-center justify-center">
                      {img ? (
                        <img
                          src={img}
                          alt={product.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Package size={24} className="text-slate-400" />
                      )}
                      {discountPct > 0 && (
                        <span className="absolute top-1.5 left-1.5 rounded-md bg-emerald-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white shadow-xs">
                          {discountPct}% OFF
                        </span>
                      )}
                    </div>

                    {/* Details */}
                    <div className="flex-1 min-w-0 space-y-2">
                      {/* Metadata Badges */}
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold">
                          <Tag size={11} />
                          {categoryName}
                        </span>

                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-semibold">
                          <Store size={11} />
                          {vendorName}
                        </span>

                        {product.sku && (
                          <span className="font-mono text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700 px-2 py-0.5 rounded-md">
                            SKU: {product.sku}
                          </span>
                        )}

                        {stockQty <= 0 ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full font-bold bg-rose-50 text-rose-700 border border-rose-200">
                            Out of Stock
                          </span>
                        ) : stockQty <= threshold ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full font-bold bg-amber-50 text-amber-700 border border-amber-200">
                            Low Stock ({stockQty} units)
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            In Stock ({stockQty} units)
                          </span>
                        )}

                        {Number(product.rating || 0) > 0 && (
                          <span className="inline-flex items-center gap-1 text-amber-600 font-bold">
                            <Star
                              size={12}
                              className="fill-amber-400 text-amber-400"
                            />
                            {Number(product.rating).toFixed(1)}
                            {Number(product.numReviews || 0) > 0 && (
                              <span className="text-slate-400 font-medium">
                                ({product.numReviews})
                              </span>
                            )}
                          </span>
                        )}
                      </div>

                      {/* Title & Description */}
                      <div>
                        <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white leading-snug">
                          {product.name}
                        </h3>
                        {product.shortDescription && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                            {product.shortDescription}
                          </p>
                        )}
                      </div>

                      {/* Share URL Preview */}
                      {canRecommend && (
                        <div className="flex items-center gap-2 pt-0.5 min-w-0">
                          <span className="inline-flex items-center gap-1.5 w-full sm:w-auto max-w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-2.5 py-1 text-[11px] font-mono text-slate-600 dark:text-slate-300 overflow-hidden">
                            <Link2
                              size={12}
                              className="text-[#004AC6] shrink-0"
                            />
                            <span className="truncate">{shareUrl}</span>
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right: Price Summary & Actions */}
                  <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-end justify-between gap-4 pt-3 lg:pt-0 border-t lg:border-t-0 lg:border-l border-slate-100 dark:border-slate-800 lg:pl-5 shrink-0">
                    {/* Price Summary */}
                    <div className="flex-1 w-full lg:text-right space-y-3">
                      {/* Studio Price */}
                      <div className="flex flex-row justify-between items-start sm:items-start lg:items-end gap-0.5">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Studio Customer Price
                        </p>

                        <div className="flex items-baseline sm:justify-start lg:justify-end gap-2 mt-0.5">
                          <span className="text-xl font-black text-slate-900 dark:text-white">
                            ₹{sellingPrice.toLocaleString("en-IN")}
                          </span>

                          {compareAt > sellingPrice && (
                            <span className="text-xs text-slate-400 line-through">
                              ₹{compareAt.toLocaleString("en-IN")}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Distributor Pricing */}
                      <div className="grid grid-cols-2 gap-3 lg:text-right border-t border-slate-100 dark:border-slate-800 pt-3">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Referral Commission
                          </p>
                          {canRecommend ? (
                            (() => {
                              const rawVal = Number(
                                recSettings?.commissionValue || 0,
                              );
                              if (recSettings?.commissionType === "FIXED") {
                                return (
                                  <>
                                    <p className="text-sm font-bold text-emerald-600 mt-1">
                                      ₹{rawVal.toLocaleString("en-IN")}
                                    </p>
                                    <p className="text-[10px] text-slate-400">
                                      Fixed Per Sale
                                    </p>
                                  </>
                                );
                              }
                              const poolCalc = calculatePoolShareBreakdown(
                                sellingPrice,
                                rawVal,
                                allowedPoolLevels,
                                poolDecayRatio,
                              );
                              return (
                                <>
                                  <p className="text-sm font-bold text-emerald-600 mt-1">
                                    ₹{poolCalc.level1Share.toFixed(2)} (
                                    {poolCalc.level1EffectivePct.toFixed(2)}%)
                                  </p>
                                </>
                              );
                            })()
                          ) : (
                            <p className="text-xs font-semibold text-slate-400 mt-1">
                              Not Enabled
                            </p>
                          )}
                        </div>
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Distributor Price
                          </p>
                          {canStockPurchase ? (
                            <>
                              <p className="text-sm font-bold text-slate-800 dark:text-slate-200 mt-1">
                                ₹{distributorPrice.toLocaleString("en-IN")}
                              </p>
                              <p className="text-[10px] text-slate-400">
                                Stock Purchase
                                {Number(stockResale?.minimumPurchaseQuantity) >
                                1
                                  ? ` • Min ${stockResale?.minimumPurchaseQuantity}`
                                  : ""}
                              </p>
                            </>
                          ) : (
                            <p className="text-xs font-semibold text-slate-400 mt-1">
                              Not Enabled
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="grid grid-cols-2 sm:flex sm:flex-wrap lg:flex-nowrap items-center gap-2 w-full sm:w-auto">
                      {canRecommend && (
                        <button
                          type="button"
                          onClick={() => void handleCopyLink(product)}
                          className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold shadow-xs transition cursor-pointer ${
                            isCopied
                              ? "bg-emerald-600 text-white"
                              : "bg-[#004AC6] hover:bg-blue-700 text-white"
                          }`}
                        >
                          {isCopied ? <Check size={14} /> : <Copy size={14} />}
                          <span>{isCopied ? "Link Copied" : "Copy Link"}</span>
                        </button>
                      )}

                      {canStockPurchase && (
                        <button
                          type="button"
                          disabled={stockQty <= 0}
                          onClick={() =>
                            lockedEntry
                              ? setLockDrawerOpen(true)
                              : handleLockStock(product)
                          }
                          className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold shadow-xs transition cursor-pointer border disabled:opacity-50 disabled:cursor-not-allowed ${
                            lockedEntry
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                          }`}
                        >
                          <Lock size={13} />
                          <span>
                            {stockQty <= 0
                              ? "Out of Stock"
                              : lockedEntry
                                ? `Locked (${lockedEntry.lockedQty})`
                                : "Lock Stock"}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Pagination Footer */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3.5 text-xs">
        <div className="flex items-center gap-3 text-slate-500 font-medium">
          <span>
            Showing{" "}
            <strong className="text-slate-800 dark:text-white">
              {startItem}
            </strong>
            –
            <strong className="text-slate-800 dark:text-white">
              {endItem}
            </strong>{" "}
            of{" "}
            <strong className="text-slate-800 dark:text-white">{total}</strong>{" "}
            products
          </span>

          <select
            aria-label="Products per page"
            value={limit}
            onChange={(e) => {
              setLoading(true);
              setLimit(Number(e.target.value));
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <option value={10}>10 / page</option>
            <option value={12}>12 / page</option>
            <option value={24}>24 / page</option>
            <option value={50}>50 / page</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-1">
          <button
            type="button"
            disabled={page <= 1 || loading}
            onClick={() => {
              setLoading(true);
              setPage((p) => Math.max(1, p - 1));
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 font-semibold hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronLeft size={14} /> Prev
          </button>

          {pageNumbers.map((item, idx) =>
            item === "ellipsis" ? (
              <span key={`e-${idx}`} className="px-2 text-slate-400">
                ...
              </span>
            ) : (
              <button
                key={item}
                type="button"
                onClick={() => {
                  if (item === page) return;
                  setLoading(true);
                  setPage(item);
                }}
                className={`min-w-[32px] h-8 px-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                  item === page
                    ? "bg-[#004AC6] text-white shadow-2xs"
                    : "border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50"
                }`}
              >
                {item}
              </button>
            ),
          )}

          <button
            type="button"
            disabled={page >= totalPages || loading}
            onClick={() => {
              setLoading(true);
              setPage((p) => Math.min(totalPages, p + 1));
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 font-semibold hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            Next <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
