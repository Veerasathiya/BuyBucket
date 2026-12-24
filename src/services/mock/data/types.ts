export type VariantPreset =
  | 'none'
  | 'phone'
  | 'tablet'
  | 'laptop'
  | 'color-tech'
  | 'apparel'
  | 'footwear-men'
  | 'footwear-women'
  | 'frame-color'
  | 'bag-color'
  | 'shade'
  | 'fragrance'
  | 'pack';

/** Product record as stored in the generated sample catalog. */
export interface RawProduct {
  id: string;
  slug: string;
  title: string;
  brand: string;
  description: string;
  categoryId: string;
  subcategoryId: string;
  price: number;
  mrp: number;
  discountPercent: number;
  rating: number;
  ratingCount: number;
  stock: number;
  images: string[];
  thumbnail: string;
  tags: string[];
  sku: string;
  weightGrams: number;
  dimensionsCm: number[];
  warranty: string;
  returnDays: number;
  gstRate: number;
  variantPreset: VariantPreset;
  /** Days since the product was listed; used to derive `createdAt` relative to today. */
  listedDaysAgo: number;
}
