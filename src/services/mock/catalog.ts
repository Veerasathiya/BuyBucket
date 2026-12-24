/**
 * In-memory product catalog for the mock backend: categories, products (with variants,
 * specifications and badges), search, filtering, sorting, banners, coupons and reviews.
 */
import { categoryAccents } from '@/theme/colors';
import type {
  Banner,
  Category,
  Coupon,
  IconName,
  Product,
  ProductBadge,
  ProductCollection,
  ProductFacets,
  ProductSort,
  ProductSummary,
  Review,
  SearchSuggestion,
  StarRating,
  VariantGroup,
  VariantOption,
} from '@/types';
import { createRandom, hashString } from '@/utils/random';

import { RAW_PRODUCTS } from './data/products.data';
import type { RawProduct } from './data/types';

const DAY = 86_400_000;
const CATALOG_EPOCH = Date.now();

/* ---------------------------------------------------------------------------------------------
 * Categories
 * -------------------------------------------------------------------------------------------*/

interface CategoryDef {
  id: string;
  name: string;
  description: string;
  icon: IconName;
  color: string;
  subcategories: { id: string; name: string }[];
}

const CATEGORY_DEFS: CategoryDef[] = [
  {
    id: 'mobiles',
    name: 'Mobiles',
    description: 'Latest smartphones & tablets',
    icon: 'phone-portrait-outline',
    color: categoryAccents.blue,
    subcategories: [
      { id: 'smartphones', name: 'Smartphones' },
      { id: 'tablets', name: 'Tablets' },
    ],
  },
  {
    id: 'electronics',
    name: 'Electronics',
    description: 'Laptops, audio & smart gadgets',
    icon: 'headset-outline',
    color: categoryAccents.violet,
    subcategories: [
      { id: 'laptops', name: 'Laptops' },
      { id: 'audio', name: 'Audio & Speakers' },
      { id: 'gadgets', name: 'Gadgets & Accessories' },
    ],
  },
  {
    id: 'men',
    name: 'Men',
    description: 'Clothing, footwear & accessories',
    icon: 'man-outline',
    color: categoryAccents.teal,
    subcategories: [
      { id: 'men-clothing', name: 'Shirts & T-Shirts' },
      { id: 'men-footwear', name: 'Footwear' },
      { id: 'men-watches', name: 'Watches' },
      { id: 'sunglasses', name: 'Sunglasses' },
    ],
  },
  {
    id: 'women',
    name: 'Women',
    description: 'Dresses, footwear, bags & jewellery',
    icon: 'woman-outline',
    color: categoryAccents.pink,
    subcategories: [
      { id: 'women-dresses', name: 'Dresses' },
      { id: 'women-footwear', name: 'Footwear' },
      { id: 'handbags', name: 'Handbags' },
      { id: 'jewellery', name: 'Jewellery' },
      { id: 'women-watches', name: 'Watches' },
    ],
  },
  {
    id: 'beauty',
    name: 'Beauty',
    description: 'Makeup, fragrances & skin care',
    icon: 'sparkles-outline',
    color: categoryAccents.red,
    subcategories: [
      { id: 'makeup', name: 'Makeup' },
      { id: 'fragrances', name: 'Fragrances' },
      { id: 'skin-care', name: 'Skin Care' },
    ],
  },
  {
    id: 'home',
    name: 'Home & Kitchen',
    description: 'Furniture, decor & kitchen essentials',
    icon: 'home-outline',
    color: categoryAccents.amber,
    subcategories: [
      { id: 'furniture', name: 'Furniture' },
      { id: 'home-decor', name: 'Home Decor' },
      { id: 'kitchen', name: 'Kitchen & Dining' },
    ],
  },
  {
    id: 'sports',
    name: 'Sports',
    description: 'Gear for every game',
    icon: 'football-outline',
    color: categoryAccents.green,
    subcategories: [
      { id: 'cricket', name: 'Cricket' },
      { id: 'ball-sports', name: 'Team Sports' },
      { id: 'racket-sports', name: 'Racket Sports' },
      { id: 'golf', name: 'Golf' },
    ],
  },
  {
    id: 'grocery',
    name: 'Grocery',
    description: 'Fresh produce & daily essentials',
    icon: 'basket-outline',
    color: categoryAccents.orange,
    subcategories: [
      { id: 'fruits-vegetables', name: 'Fruits & Vegetables' },
      { id: 'dairy-meat', name: 'Dairy, Eggs & Meat' },
      { id: 'beverages', name: 'Beverages' },
      { id: 'staples', name: 'Staples' },
      { id: 'home-pet', name: 'Household & Pets' },
    ],
  },
];

const SUBCATEGORY_NAMES = new Map(
  CATEGORY_DEFS.flatMap((category) => category.subcategories.map((sub) => [sub.id, sub.name] as const))
);
const CATEGORY_NAMES = new Map(CATEGORY_DEFS.map((category) => [category.id, category.name] as const));

/* ---------------------------------------------------------------------------------------------
 * Variants, highlights and specifications
 * -------------------------------------------------------------------------------------------*/

function roundDelta(value: number): number {
  if (value >= 1000) return Math.round(value / 500) * 500;
  if (value >= 100) return Math.round(value / 50) * 50;
  return Math.round(value / 10) * 10;
}

type Swatch = { label: string; swatch: string };

const PHONE_COLORS: Swatch[] = [
  { label: 'Midnight Black', swatch: '#1F2430' },
  { label: 'Starlight', swatch: '#EFE6D6' },
  { label: 'Sierra Blue', swatch: '#9BB5CE' },
  { label: 'Graphite', swatch: '#4A4A4F' },
  { label: 'Ocean Green', swatch: '#3E7D6E' },
  { label: 'Coral Red', swatch: '#E5534B' },
];
const TECH_COLORS: Swatch[] = [
  { label: 'White', swatch: '#F4F4F6' },
  { label: 'Space Grey', swatch: '#5B5E66' },
  { label: 'Midnight Blue', swatch: '#24324A' },
];
const APPAREL_COLORS: Swatch[] = [
  { label: 'Navy', swatch: '#1F2A44' },
  { label: 'Black', swatch: '#1B1B1F' },
  { label: 'Olive', swatch: '#6B7A3A' },
  { label: 'Maroon', swatch: '#7A1F2B' },
  { label: 'Sky Blue', swatch: '#7FB2E5' },
  { label: 'Beige', swatch: '#D8C3A5' },
];
const FRAME_COLORS: Swatch[] = [
  { label: 'Matte Black', swatch: '#1C1C1E' },
  { label: 'Tortoise', swatch: '#7B4A2A' },
  { label: 'Gold', swatch: '#C9A64B' },
];
const BAG_COLORS: Swatch[] = [
  { label: 'Black', swatch: '#1B1B1F' },
  { label: 'Tan', swatch: '#B7814A' },
  { label: 'Navy', swatch: '#1F2A44' },
  { label: 'Blush Pink', swatch: '#E8B4B8' },
];
const SHADES: Swatch[] = [
  { label: 'Ruby Red', swatch: '#9B111E' },
  { label: 'Nude Pink', swatch: '#D7A49A' },
  { label: 'Berry', swatch: '#7E2850' },
  { label: 'Coral', swatch: '#F0755B' },
];

function colorGroup(id: string, name: string, colors: Swatch[], count: number, seed: number): VariantGroup {
  const random = createRandom(seed);
  const picked = random.shuffle(colors).slice(0, count);
  return {
    id,
    name,
    kind: 'color',
    required: true,
    options: picked.map((color) => ({
      id: color.label.toLowerCase().replace(/\s+/g, '-'),
      label: color.label,
      swatch: color.swatch,
      priceDelta: 0,
      inStock: true,
    })),
  };
}

function optionGroup(id: string, name: string, options: [string, number][]): VariantGroup {
  return {
    id,
    name,
    kind: 'option',
    required: true,
    options: options.map(([label, priceDelta]) => ({
      id: label.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      label,
      priceDelta,
      inStock: true,
    })),
  };
}

function sizeGroup(sizes: string[], seed: number): VariantGroup {
  const random = createRandom(seed);
  const soldOut = random.chance(0.7) ? random.int(0, sizes.length - 1) : -1;
  const options: VariantOption[] = sizes.map((size, index) => ({
    id: size.toLowerCase().replace(/\s+/g, '-'),
    label: size,
    priceDelta: 0,
    inStock: index !== soldOut,
  }));
  return { id: 'size', name: 'Size', kind: 'size', required: true, options };
}

function buildVariants(raw: RawProduct): VariantGroup[] {
  const seed = hashString(raw.id);
  const p = raw.price;
  switch (raw.variantPreset) {
    case 'phone':
      return [
        optionGroup('storage', 'Storage', [
          ['128 GB', 0],
          ['256 GB', roundDelta(p * 0.12)],
          ['512 GB', roundDelta(p * 0.3)],
        ]),
        colorGroup('color', 'Colour', PHONE_COLORS, 3, seed),
      ];
    case 'tablet':
      return [
        optionGroup('storage', 'Storage', [
          ['64 GB', 0],
          ['128 GB', roundDelta(p * 0.1)],
          ['256 GB', roundDelta(p * 0.24)],
        ]),
        colorGroup('color', 'Colour', TECH_COLORS, 2, seed),
      ];
    case 'laptop':
      return [
        optionGroup('config', 'Configuration', [
          ['16 GB RAM · 512 GB SSD', 0],
          ['16 GB RAM · 1 TB SSD', roundDelta(p * 0.1)],
          ['32 GB RAM · 1 TB SSD', roundDelta(p * 0.24)],
        ]),
      ];
    case 'color-tech':
      return [colorGroup('color', 'Colour', TECH_COLORS, 2, seed)];
    case 'apparel':
      return [sizeGroup(['XS', 'S', 'M', 'L', 'XL', 'XXL'], seed), colorGroup('color', 'Colour', APPAREL_COLORS, 3, seed + 1)];
    case 'footwear-men':
      return [sizeGroup(['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11'], seed)];
    case 'footwear-women':
      return [sizeGroup(['UK 3', 'UK 4', 'UK 5', 'UK 6', 'UK 7', 'UK 8'], seed)];
    case 'frame-color':
      return [colorGroup('color', 'Frame colour', FRAME_COLORS, 3, seed)];
    case 'bag-color':
      return [colorGroup('color', 'Colour', BAG_COLORS, 3, seed)];
    case 'shade':
      return [colorGroup('shade', 'Shade', SHADES, 3, seed)];
    case 'fragrance':
      return [
        optionGroup('volume', 'Volume', [
          ['50 ml', 0],
          ['100 ml', roundDelta(p * 0.55)],
        ]),
      ];
    case 'pack':
      return [
        optionGroup('pack', 'Pack size', [
          ['Regular pack', 0],
          ['Family pack (2x)', roundDelta(p * 0.9)],
        ]),
      ];
    default:
      return [];
  }
}

const HIGHLIGHTS: Record<string, string[]> = {
  smartphones: ['Vivid edge-to-edge display', 'Multi-lens camera system for sharp low-light shots', 'All-day battery with fast charging'],
  tablets: ['Immersive display for work and play', 'Slim, lightweight design', 'Long-lasting battery for all-day use'],
  laptops: ['High-performance processor for multitasking', 'Ultra-fast SSD storage', 'Backlit keyboard and premium build'],
  audio: ['Rich, immersive sound', 'Seamless wireless pairing', 'Built-in microphone for calls'],
  gadgets: ['Compact, travel-friendly design', 'Works with most smartphones', 'Durable everyday build'],
  'men-clothing': ['Soft, breathable fabric', 'Regular fit for all-day comfort', 'Machine washable'],
  'men-footwear': ['Cushioned insole for comfort', 'Durable rubber outsole with grip', 'Breathable upper'],
  'men-watches': ['Precision movement', 'Water resistant', 'Premium stainless steel case'],
  sunglasses: ['100% UV protection', 'Lightweight frame', 'Comes with a protective case'],
  'women-dresses': ['Flattering, comfortable fit', 'Soft, skin-friendly fabric', 'Easy care: gentle machine wash'],
  'women-footwear': ['Cushioned footbed', 'Anti-slip sole', 'Stylish everyday design'],
  handbags: ['Spacious main compartment', 'Premium vegan leather', 'Adjustable strap'],
  jewellery: ['Nickel and lead free', 'Hypoallergenic finish', 'Gift-ready packaging'],
  'women-watches': ['Elegant dial design', 'Water resistant', 'Comfortable strap'],
  makeup: ['Long-lasting formula', 'Dermatologically tested', 'Cruelty free'],
  fragrances: ['Long-lasting fragrance', 'Signature notes for every occasion', 'Elegant gift-ready bottle'],
  'skin-care': ['Gentle on skin', 'Paraben free', 'Suitable for daily use'],
  furniture: ['Solid, long-lasting construction', 'Premium finish', 'Free installation in select cities'],
  'home-decor': ['Adds warmth to any room', 'Handcrafted finish', 'Easy to clean'],
  kitchen: ['Food-grade materials', 'Easy to clean', 'Built for everyday cooking'],
  cricket: ['Match-grade quality', 'Balanced for control', 'Built to last'],
  'ball-sports': ['Durable all-weather build', 'Excellent grip and control', 'Ideal for training and matches'],
  'racket-sports': ['Lightweight and balanced', 'Great control and power', 'Suitable for all skill levels'],
  golf: ['Engineered for distance', 'Consistent performance', 'Tour-level feel'],
  'fruits-vegetables': ['Farm fresh, handpicked', 'Quality checked before dispatch', 'Packed hygienically'],
  'dairy-meat': ['Freshly sourced every day', 'Hygienically processed', 'Delivered in cold packaging'],
  beverages: ['Refreshing taste', 'No artificial colours', 'Best served chilled'],
  staples: ['Premium quality', 'Rich in nutrition', 'Sealed for freshness'],
  'home-pet': ['Everyday essential', 'Value pack', 'Trusted quality'],
};

const SELLERS = ['BuyBucket Retail', 'Prime Traders', 'UrbanKart Sellers', 'TechHub India', 'StyleMart', 'FreshFields'];

function specificationsFor(raw: RawProduct): Product['specifications'] {
  const [w, h, d] = raw.dimensionsCm;
  const weight = raw.weightGrams >= 1000 ? `${(raw.weightGrams / 1000).toFixed(1)} kg` : `${raw.weightGrams} g`;
  const specs = [
    { label: 'Brand', value: raw.brand },
    { label: 'Category', value: SUBCATEGORY_NAMES.get(raw.subcategoryId) ?? raw.subcategoryId },
    { label: 'Model / SKU', value: raw.sku },
    { label: 'Weight', value: weight },
    { label: 'Dimensions', value: `${w} × ${h} × ${d} cm` },
    { label: 'Warranty', value: raw.warranty },
  ];
  if (raw.categoryId === 'men' || raw.categoryId === 'women') {
    specs.push({ label: 'Fit', value: 'Regular' }, { label: 'Care', value: 'Machine wash cold' });
  }
  specs.push({ label: 'Country of origin', value: raw.categoryId === 'grocery' ? 'India' : 'Imported' });
  return specs;
}

/* ---------------------------------------------------------------------------------------------
 * Products
 * -------------------------------------------------------------------------------------------*/

function computeBadges(): Map<string, ProductBadge[]> {
  const badges = new Map<string, ProductBadge[]>(RAW_PRODUCTS.map((raw) => [raw.id, []]));
  const add = (ids: string[], badge: ProductBadge) => ids.forEach((id) => badges.get(id)?.push(badge));

  const byPopularity = [...RAW_PRODUCTS].sort((a, b) => b.ratingCount - a.ratingCount);
  add(byPopularity.slice(0, 24).map((raw) => raw.id), 'bestseller');

  const trendingScore = (raw: RawProduct) =>
    createRandom(hashString(`trend-${raw.id}`)).next() + raw.rating / 5 + (raw.listedDaysAgo < 60 ? 0.35 : 0);
  const trending = RAW_PRODUCTS.filter((raw) => raw.categoryId !== 'grocery')
    .sort((a, b) => trendingScore(b) - trendingScore(a))
    .slice(0, 24);
  add(trending.map((raw) => raw.id), 'trending');

  add(RAW_PRODUCTS.filter((raw) => raw.listedDaysAgo <= 21).map((raw) => raw.id), 'new');
  add(RAW_PRODUCTS.filter((raw) => raw.discountPercent >= 40 && raw.stock > 0).map((raw) => raw.id), 'deal');
  return badges;
}

function buildProduct(raw: RawProduct, badges: ProductBadge[]): Product {
  const random = createRandom(hashString(`product-${raw.id}`));
  const variants = buildVariants(raw);
  const returnDays = raw.categoryId === 'grocery' ? 0 : raw.returnDays || 7;
  const reviewCount = 6 + (hashString(raw.id) % 14);
  return {
    id: raw.id,
    slug: raw.slug,
    title: raw.title,
    brand: raw.brand,
    categoryId: raw.categoryId,
    subcategoryId: raw.subcategoryId,
    thumbnail: raw.thumbnail,
    price: raw.price,
    mrp: raw.mrp,
    discountPercent: raw.discountPercent,
    rating: raw.rating,
    ratingCount: raw.ratingCount,
    stock: raw.stock,
    hasVariants: variants.length > 0,
    badges,
    gstRate: raw.gstRate,
    description: raw.description,
    highlights: [...(HIGHLIGHTS[raw.subcategoryId] ?? []), raw.warranty],
    images: raw.images,
    tags: raw.tags,
    variants,
    specifications: specificationsFor(raw),
    warranty: raw.warranty,
    returnDays,
    codAvailable: raw.price < 50000,
    seller: { name: random.pick(SELLERS), rating: Math.round((3.9 + random.next()) * 10) / 10 },
    reviewCount,
    createdAt: new Date(CATALOG_EPOCH - raw.listedDaysAgo * DAY).toISOString(),
  };
}

const BADGES = computeBadges();
export const PRODUCTS: Product[] = RAW_PRODUCTS.map((raw) => buildProduct(raw, BADGES.get(raw.id) ?? []));
const PRODUCT_MAP = new Map(PRODUCTS.map((product) => [product.id, product]));

export function findProduct(id: string): Product | undefined {
  return PRODUCT_MAP.get(id);
}

export function toSummary(product: Product): ProductSummary {
  return {
    id: product.id,
    slug: product.slug,
    title: product.title,
    brand: product.brand,
    categoryId: product.categoryId,
    subcategoryId: product.subcategoryId,
    thumbnail: product.thumbnail,
    price: product.price,
    mrp: product.mrp,
    discountPercent: product.discountPercent,
    rating: product.rating,
    ratingCount: product.ratingCount,
    stock: product.stock,
    hasVariants: product.hasVariants,
    badges: product.badges,
    gstRate: product.gstRate,
  };
}

const popularity = (product: Product) => product.rating * Math.log10(product.ratingCount + 10);

export const CATEGORIES: Category[] = CATEGORY_DEFS.map((def) => {
  const products = PRODUCTS.filter((product) => product.categoryId === def.id);
  const top = [...products].sort((a, b) => popularity(b) - popularity(a));
  return {
    id: def.id,
    name: def.name,
    description: def.description,
    icon: def.icon,
    color: def.color,
    image: top[0]?.thumbnail ?? '',
    productCount: products.length,
    subcategories: def.subcategories.map((sub) => {
      const subProducts = top.filter((product) => product.subcategoryId === sub.id);
      return {
        id: sub.id,
        categoryId: def.id,
        name: sub.name,
        image: subProducts[0]?.thumbnail ?? '',
        productCount: subProducts.length,
      };
    }),
  };
});

/* ---------------------------------------------------------------------------------------------
 * Search, filtering and sorting
 * -------------------------------------------------------------------------------------------*/

const SYNONYMS: Record<string, string[]> = {
  phone: ['smartphone', 'smartphones', 'mobile', 'iphone'],
  mobile: ['smartphone', 'phone', 'mobiles'],
  shoes: ['footwear', 'sneakers', 'shoe', 'heels', 'trainers', 'slipper'],
  shoe: ['footwear', 'sneakers', 'shoes', 'heels'],
  watch: ['watches', 'rolex'],
  headphones: ['airpods', 'earphones', 'audio', 'beats'],
  earphones: ['airpods', 'beats', 'audio'],
  perfume: ['fragrance', 'fragrances', 'eau', 'parfum'],
  dress: ['dresses', 'frock', 'gown'],
  bag: ['handbag', 'backpack', 'bags'],
  laptop: ['laptops', 'macbook', 'notebook'],
  tv: ['television'],
  lipstick: ['makeup', 'lip'],
};

function tokenVariants(token: string): string[] {
  const variants = new Set([token, ...(SYNONYMS[token] ?? [])]);
  if (token.length > 3 && token.endsWith('s')) variants.add(token.slice(0, -1));
  return [...variants];
}

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** 2 = a word starts with `term`, 1 = substring match (terms of 3+ characters only), 0 = none. */
function matchStrength(text: string, term: string): number {
  if (!text.includes(term)) return 0;
  if (new RegExp(`(^|[^a-z0-9])${escapeRegExp(term)}`).test(text)) return 2;
  return term.length >= 3 ? 1 : 0;
}

/** Relevance of a product for search tokens; 0 when any token does not match. */
function searchScore(product: Product, tokens: string[]): number {
  const fields: [text: string, prefixWeight: number, substringWeight: number][] = [
    [product.title.toLowerCase(), 5, 2],
    [product.brand.toLowerCase(), 4, 1],
    [`${CATEGORY_NAMES.get(product.categoryId) ?? ''} ${SUBCATEGORY_NAMES.get(product.subcategoryId) ?? ''}`.toLowerCase(), 5, 1],
    [product.tags.join(' ').toLowerCase(), 1, 0],
  ];
  let total = 0;
  for (const token of tokens) {
    let tokenScore = 0;
    for (const [text, prefixWeight, substringWeight] of fields) {
      let best = 0;
      for (const variant of tokenVariants(token)) {
        const strength = matchStrength(text, variant);
        best = Math.max(best, strength === 2 ? prefixWeight : strength === 1 ? substringWeight : 0);
      }
      tokenScore += best;
    }
    if (tokenScore === 0) return 0;
    total += tokenScore;
  }
  return total;
}

export interface CatalogQuery {
  q?: string;
  categoryId?: string;
  subcategoryId?: string;
  collection?: ProductCollection;
  ids?: string[];
  brands?: string[];
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  minDiscount?: number;
  inStockOnly?: boolean;
  sort?: ProductSort;
  recent?: string[];
}

function inCollection(product: Product, collection: ProductCollection): boolean {
  switch (collection) {
    case 'trending':
      return product.badges.includes('trending');
    case 'bestsellers':
      return product.badges.includes('bestseller');
    case 'new':
      return Date.now() - new Date(product.createdAt).getTime() <= 45 * DAY;
    case 'deals':
      return product.discountPercent >= 35 && product.stock > 0;
    case 'recommended':
      return true;
  }
}

/** Applies search, category and collection filters (no facet filters). */
function baseResults(query: CatalogQuery): { products: Product[]; scores: Map<string, number> } {
  const scores = new Map<string, number>();
  let products = PRODUCTS;

  if (query.ids?.length) {
    const order = new Map(query.ids.map((id, index) => [id, index]));
    products = products.filter((product) => order.has(product.id));
    products = [...products].sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  }
  if (query.collection === 'recommended') {
    products = getRecommended(query.recent ?? [], 60);
  }
  const tokens = (query.q ?? '').toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length) {
    products = products.filter((product) => {
      const score = searchScore(product, tokens);
      if (score > 0) scores.set(product.id, score);
      return score > 0;
    });
  }
  if (query.categoryId) products = products.filter((product) => product.categoryId === query.categoryId);
  if (query.subcategoryId) products = products.filter((product) => product.subcategoryId === query.subcategoryId);
  if (query.collection && query.collection !== 'recommended') {
    const collection = query.collection;
    products = products.filter((product) => inCollection(product, collection));
  }
  return { products, scores };
}

function defaultSort(query: CatalogQuery): ProductSort {
  if (query.q) return 'relevance';
  if (query.collection === 'new') return 'newest';
  if (query.collection === 'deals') return 'discount';
  return 'relevance';
}

export function queryProducts(query: CatalogQuery): Product[] {
  const { products, scores } = baseResults(query);
  let results = products;

  if (query.brands?.length) {
    const brands = new Set(query.brands.map((brand) => brand.toLowerCase()));
    results = results.filter((product) => brands.has(product.brand.toLowerCase()));
  }
  if (query.minPrice !== undefined) results = results.filter((product) => product.price >= (query.minPrice ?? 0));
  if (query.maxPrice !== undefined) results = results.filter((product) => product.price <= (query.maxPrice ?? Infinity));
  if (query.minRating) results = results.filter((product) => product.rating >= (query.minRating ?? 0));
  if (query.minDiscount) results = results.filter((product) => product.discountPercent >= (query.minDiscount ?? 0));
  if (query.inStockOnly) results = results.filter((product) => product.stock > 0);

  // Explicit id lists and personalised collections keep their own order unless a sort is chosen.
  const keepOrder = (query.ids?.length || query.collection === 'recommended') && (!query.sort || query.sort === 'relevance');
  if (keepOrder) return results;

  const sort = query.sort && !(query.sort === 'relevance' && !query.q) ? query.sort : defaultSort(query);
  const sorted = [...results];
  switch (sort) {
    case 'popularity':
      sorted.sort((a, b) => b.ratingCount - a.ratingCount);
      break;
    case 'price_asc':
      sorted.sort((a, b) => a.price - b.price);
      break;
    case 'price_desc':
      sorted.sort((a, b) => b.price - a.price);
      break;
    case 'newest':
      sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      break;
    case 'rating':
      sorted.sort((a, b) => b.rating - a.rating || b.ratingCount - a.ratingCount);
      break;
    case 'discount':
      sorted.sort((a, b) => b.discountPercent - a.discountPercent);
      break;
    default:
      sorted.sort(
        (a, b) => (scores.get(b.id) ?? 0) - (scores.get(a.id) ?? 0) || popularity(b) - popularity(a)
      );
  }
  // Out-of-stock items sink to the bottom, as on most storefronts.
  return sorted.sort((a, b) => Number(b.stock > 0) - Number(a.stock > 0));
}

export function getFacets(query: CatalogQuery): ProductFacets {
  const { products } = baseResults(query);
  const brandCounts = new Map<string, number>();
  products.forEach((product) => brandCounts.set(product.brand, (brandCounts.get(product.brand) ?? 0) + 1));
  const prices = products.map((product) => product.price);
  return {
    total: products.length,
    brands: [...brandCounts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
    priceRange: prices.length ? { min: Math.min(...prices), max: Math.max(...prices) } : { min: 0, max: 0 },
  };
}

export function getRecommended(recentIds: string[], limit: number): Product[] {
  const recent = recentIds.map((id) => PRODUCT_MAP.get(id)).filter((product): product is Product => !!product);
  const recentSet = new Set(recentIds);
  const subcategories = new Set(recent.map((product) => product.subcategoryId));
  const categories = new Set(recent.map((product) => product.categoryId));

  const score = (product: Product) =>
    popularity(product) +
    (subcategories.has(product.subcategoryId) ? 6 : 0) +
    (categories.has(product.categoryId) ? 3 : 0) +
    createRandom(hashString(`rec-${product.id}`)).next();

  return PRODUCTS.filter((product) => !recentSet.has(product.id) && product.stock > 0 && product.rating >= 3.8)
    .sort((a, b) => score(b) - score(a))
    .slice(0, limit);
}

export function getRelated(product: Product, limit = 10): Product[] {
  return PRODUCTS.filter((candidate) => candidate.id !== product.id && candidate.categoryId === product.categoryId)
    .sort(
      (a, b) =>
        Number(b.subcategoryId === product.subcategoryId) - Number(a.subcategoryId === product.subcategoryId) ||
        popularity(b) - popularity(a)
    )
    .slice(0, limit);
}

export function getSuggestions(q: string): SearchSuggestion[] {
  const term = q.trim().toLowerCase();
  if (!term) return [];
  const suggestions: SearchSuggestion[] = [];

  for (const category of CATEGORIES) {
    if (matchStrength(category.name.toLowerCase(), term) === 2) {
      suggestions.push({ type: 'category', id: category.id, label: category.name, sublabel: 'Category' });
    }
    for (const sub of category.subcategories) {
      if (matchStrength(sub.name.toLowerCase(), term) === 2) {
        suggestions.push({ type: 'category', id: `${category.id}/${sub.id}`, label: sub.name, sublabel: `in ${category.name}` });
      }
    }
  }
  const brands = [...new Set(PRODUCTS.map((product) => product.brand))].filter(
    (brand) => matchStrength(brand.toLowerCase(), term) === 2
  );
  brands.slice(0, 3).forEach((brand) => suggestions.push({ type: 'brand', id: brand, label: brand, sublabel: 'Brand' }));

  const tokens = term.split(/\s+/).filter(Boolean);
  PRODUCTS.map((product) => ({ product, score: searchScore(product, tokens) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || popularity(b.product) - popularity(a.product))
    .slice(0, 6)
    .forEach(({ product }) =>
      suggestions.push({
        type: 'product',
        id: product.id,
        label: product.title,
        sublabel: SUBCATEGORY_NAMES.get(product.subcategoryId),
        image: product.thumbnail,
      })
    );

  return suggestions.slice(0, 10);
}

export const TRENDING_SEARCHES = ['iPhone', 'Sneakers', 'Perfume', 'Laptop', 'Handbag', 'Smart watch', 'Cricket bat', 'Sofa'];

/* ---------------------------------------------------------------------------------------------
 * Banners & coupons
 * -------------------------------------------------------------------------------------------*/

const image = (id: string) => PRODUCT_MAP.get(id)?.images[0] ?? '';

export function getBanners(): Banner[] {
  return [
    {
      id: 'electronics-sale',
      eyebrow: 'MEGA ELECTRONICS SALE',
      title: 'Up to 35% off',
      subtitle: 'Laptops, audio & smart gadgets',
      cta: 'Shop now',
      colors: ['#3B2FC9', '#7C5CFF'],
      image: image('101'),
      link: { type: 'category', categoryId: 'electronics' },
    },
    {
      id: 'fashion-fest',
      eyebrow: 'FASHION FEST',
      title: 'Min. 40% off',
      subtitle: 'Fresh styles for every occasion',
      cta: 'Explore',
      colors: ['#C2255C', '#E8573F'],
      image: image('166'),
      link: { type: 'category', categoryId: 'women' },
    },
    {
      id: 'phones',
      eyebrow: 'NEW LAUNCHES',
      title: 'Smartphones',
      subtitle: 'No-cost EMI & exchange offers',
      cta: 'Buy now',
      colors: ['#0F2027', '#2C5364'],
      image: image('123'),
      link: { type: 'category', categoryId: 'mobiles' },
    },
    {
      id: 'grocery',
      eyebrow: 'FRESH DAILY',
      title: 'Farm to door',
      subtitle: 'Fruits, veggies & daily essentials',
      cta: 'Order now',
      colors: ['#08704C', '#22935F'],
      image: image('40'),
      link: { type: 'category', categoryId: 'grocery' },
    },
    {
      id: 'deals',
      eyebrow: 'DEALS OF THE DAY',
      title: 'Prices drop at midnight',
      subtitle: 'Grab them before they are gone',
      cta: 'View deals',
      colors: ['#9A4A06', '#C9690A'],
      image: image('12'),
      link: { type: 'collection', collection: 'deals', title: 'Deals of the Day' },
    },
  ];
}

export function getCoupons(now: number): Coupon[] {
  const expiresAt = new Date(now + 30 * DAY).toISOString();
  return [
    {
      code: 'WELCOME10',
      title: '10% off your order',
      description: 'Get 10% off up to ₹300 on orders above ₹499.',
      type: 'percent',
      value: 10,
      maxDiscount: 300,
      minOrderValue: 499,
      expiresAt,
    },
    {
      code: 'FLAT250',
      title: 'Flat ₹250 off',
      description: 'Save ₹250 on orders above ₹1,999.',
      type: 'flat',
      value: 250,
      minOrderValue: 1999,
      expiresAt,
    },
    {
      code: 'MEGA15',
      title: '15% off big orders',
      description: 'Get 15% off up to ₹2,000 on orders above ₹9,999.',
      type: 'percent',
      value: 15,
      maxDiscount: 2000,
      minOrderValue: 9999,
      expiresAt,
    },
    {
      code: 'FREESHIP',
      title: 'Free delivery',
      description: 'Free delivery on orders above ₹199, including express and same-day.',
      type: 'free_delivery',
      value: 0,
      minOrderValue: 199,
      expiresAt,
    },
  ];
}

/* ---------------------------------------------------------------------------------------------
 * Reviews
 * -------------------------------------------------------------------------------------------*/

const REVIEWERS = [
  'Priya Sharma', 'Rohan Mehta', 'Ananya Iyer', 'Vikram Patel', 'Sneha Reddy', 'Arjun Nair', 'Kavya Joshi',
  'Rahul Verma', 'Ishita Banerjee', 'Karthik Subramanian', 'Meera Pillai', 'Aditya Gupta', 'Pooja Desai',
  'Siddharth Rao', 'Neha Kapoor', 'Manish Yadav', 'Divya Hegde', 'Harsh Agarwal', 'Tanvi Kulkarni',
  'Nikhil Chauhan', 'Riya Fernandes', 'Amit Singh', 'Shreya Ghosh', 'Varun Malhotra', 'Lakshmi Krishnan',
  'Farhan Sheikh', 'Gurpreet Kaur', 'Joseph Mathew', 'Ayesha Khan', 'Deepak Mishra',
];

const REVIEW_TITLES: Record<StarRating, string[]> = {
  5: ['Absolutely love it!', 'Worth every rupee', 'Excellent product', 'Highly recommended', 'Exceeded expectations', 'Perfect purchase'],
  4: ['Very good product', 'Value for money', 'Good quality', 'Pretty satisfied', 'Nice purchase', 'Does the job well'],
  3: ['Decent, could be better', 'Average product', 'Okay for the price', 'Mixed feelings', 'Not bad'],
  2: ['Not up to the mark', 'Below expectations', 'Could be much better', 'Disappointed'],
  1: ['Very poor quality', 'Do not buy', 'Waste of money', 'Terrible experience'],
};

const REVIEW_COMMENTS: Record<StarRating, string[]> = {
  5: [
    'The quality is outstanding and it looks even better in person. Delivery was quick and the packaging was secure.',
    'Been using it for a couple of weeks now and I am really impressed. Totally worth the price.',
    'Exactly as described. Great finish and it feels premium. Will definitely buy from BuyBucket again.',
    'Bought this during the sale and it was a steal. My family loves it!',
    'Superb product. Arrived a day earlier than expected and works perfectly.',
  ],
  4: [
    'Good product overall. A couple of minor issues but nothing that bothers me much.',
    'Quality is good for the price. Delivery took a little longer than promised.',
    'Happy with the purchase. Would have given five stars if the packaging was better.',
    'Works as expected and is value for money at the discounted price.',
    'Nice product, does what it says. Customer support was helpful too.',
  ],
  3: [
    'It is okay. Not as premium as the photos suggest, but usable.',
    'Average quality. Fine for occasional use.',
    'Decent product, but I expected a bit more at this price.',
    'Does the job, nothing exceptional.',
  ],
  2: [
    'Quality could have been much better. It started showing wear within a few days.',
    'Not exactly as described. The finish is not great.',
    'Delivery was fine but the product itself is underwhelming.',
  ],
  1: [
    'Received a damaged piece and the replacement took too long.',
    'Very poor quality, I would not recommend it to anyone.',
    'Completely different from what was shown. Returning it.',
  ],
};

const CATEGORY_PRAISE: Record<string, string> = {
  mobiles: 'Battery easily lasts a full day and the camera is impressive.',
  electronics: 'Performance is excellent and setup was effortless.',
  men: 'The fit is true to size and the material feels comfortable.',
  women: 'The fit is true to size and the fabric feels lovely.',
  beauty: 'Long-lasting and suits my skin well.',
  home: 'Looks elegant at home and the build is sturdy.',
  sports: 'Great grip and durability, perfect for weekend games.',
  grocery: 'Fresh and well packed. Will reorder.',
};

function gaussian(next: () => number): number {
  const u = Math.max(next(), 1e-9);
  const v = next();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

const reviewCache = new Map<string, Review[]>();

/** Deterministic seeded reviews for a product; dates are relative to `now`. */
export function getGeneratedReviews(product: Product, now: number): Review[] {
  const cached = reviewCache.get(product.id);
  if (cached) return cached;
  const random = createRandom(hashString(`reviews-${product.id}`));
  const reviews: Review[] = Array.from({ length: product.reviewCount }, (_, index) => {
    const rating = Math.min(5, Math.max(1, Math.round(product.rating + gaussian(random.next) * 0.95))) as StarRating;
    let comment = random.pick(REVIEW_COMMENTS[rating]);
    if (rating >= 4 && random.chance(0.6)) comment = `${comment} ${CATEGORY_PRAISE[product.categoryId] ?? ''}`.trim();
    return {
      id: `rev_${product.id}_${index}`,
      productId: product.id,
      userName: random.pick(REVIEWERS),
      rating,
      title: random.pick(REVIEW_TITLES[rating]),
      comment,
      createdAt: new Date(now - random.int(1, 240) * DAY - random.int(0, 86_000) * 1000).toISOString(),
      verifiedPurchase: random.chance(0.85),
      helpfulCount: Math.floor(random.next() ** 2 * 140),
    };
  });
  reviewCache.set(product.id, reviews);
  return reviews;
}

/** Distribution of all ratings (not only written reviews) consistent with the product average. */
export function ratingBreakdown(product: Product): Record<StarRating, number> {
  const weights = ([1, 2, 3, 4, 5] as StarRating[]).map((star) => {
    const base = Math.exp(-((star - product.rating) ** 2) / 1.2);
    return star === 5 && product.rating >= 4.2 ? base * 1.6 : base;
  });
  const sum = weights.reduce((total, weight) => total + weight, 0);
  const counts = weights.map((weight) => Math.round((weight / sum) * product.ratingCount));
  return { 1: counts[0], 2: counts[1], 3: counts[2], 4: counts[3], 5: counts[4] };
}
