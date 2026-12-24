import type { IconName } from './ui';

export interface Subcategory {
  id: string;
  categoryId: string;
  name: string;
  image: string;
  productCount: number;
}

export interface Category {
  id: string;
  name: string;
  description: string;
  icon: IconName;
  color: string;
  image: string;
  productCount: number;
  subcategories: Subcategory[];
}

export type VariantKind = 'size' | 'color' | 'option';

export interface VariantOption {
  id: string;
  label: string;
  /** Hex color for `color` variants. */
  swatch?: string;
  /** Amount added to the base price (INR). */
  priceDelta: number;
  inStock: boolean;
}

export interface VariantGroup {
  id: string;
  name: string;
  kind: VariantKind;
  required: boolean;
  options: VariantOption[];
}

/** Map of variant group id -> selected option id. */
export type SelectedVariants = Record<string, string>;

export type ProductBadge = 'bestseller' | 'trending' | 'new' | 'deal';

/** Lightweight product shape used by lists, cards, cart and wishlist. */
export interface ProductSummary {
  id: string;
  slug: string;
  title: string;
  brand: string;
  categoryId: string;
  subcategoryId: string;
  thumbnail: string;
  price: number;
  mrp: number;
  discountPercent: number;
  rating: number;
  ratingCount: number;
  stock: number;
  hasVariants: boolean;
  badges: ProductBadge[];
  gstRate: number;
}

export interface ProductSpecification {
  label: string;
  value: string;
}

export interface Product extends ProductSummary {
  description: string;
  highlights: string[];
  images: string[];
  tags: string[];
  variants: VariantGroup[];
  specifications: ProductSpecification[];
  warranty: string;
  /** 0 means the product cannot be returned. */
  returnDays: number;
  codAvailable: boolean;
  seller: { name: string; rating: number };
  reviewCount: number;
  createdAt: string;
}

export type ProductSort =
  | 'relevance'
  | 'popularity'
  | 'price_asc'
  | 'price_desc'
  | 'newest'
  | 'rating'
  | 'discount';

export type ProductCollection = 'trending' | 'bestsellers' | 'new' | 'recommended' | 'deals';

export interface ProductFilters {
  brands?: string[];
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  minDiscount?: number;
  inStockOnly?: boolean;
}

export interface ProductQuery extends ProductFilters {
  q?: string;
  categoryId?: string;
  subcategoryId?: string;
  collection?: ProductCollection;
  /** Explicit product ids (e.g. recently viewed). */
  ids?: string[];
  /** Recently viewed product ids, used to personalise the `recommended` collection. */
  recent?: string[];
  sort?: ProductSort;
  page?: number;
  limit?: number;
}

export interface ProductFacets {
  total: number;
  brands: { name: string; count: number }[];
  priceRange: { min: number; max: number };
}

export interface SearchSuggestion {
  type: 'product' | 'category' | 'brand' | 'query';
  id: string;
  label: string;
  sublabel?: string;
  image?: string;
}

export type BannerLink =
  | { type: 'collection'; collection: ProductCollection; title: string }
  | { type: 'category'; categoryId: string }
  | { type: 'product'; productId: string }
  | { type: 'search'; query: string };

export interface Banner {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  cta: string;
  colors: [string, string];
  image: string;
  link: BannerLink;
}

export interface HomeFeed {
  banners: Banner[];
  deals: { endsAt: string; products: ProductSummary[] };
  trending: ProductSummary[];
  bestSellers: ProductSummary[];
  newArrivals: ProductSummary[];
  recommended: ProductSummary[];
}
