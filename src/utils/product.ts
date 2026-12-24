import { COMMERCE } from '@/constants/commerce';
import type { Product, SelectedVariantInfo, SelectedVariants, VariantGroup, VariantOption } from '@/types';

export interface VariantResolution {
  /** Selected options in group order. */
  variants: SelectedVariantInfo[];
  /** Sum of the selected options' price deltas. */
  priceDelta: number;
  /** Required groups without a valid selection. */
  missingGroups: VariantGroup[];
  /** Selected options that are out of stock. */
  unavailable: VariantOption[];
}

/** Validates a variant selection against a product's variant groups. */
export function resolveVariants(groups: VariantGroup[], selected: SelectedVariants): VariantResolution {
  const variants: SelectedVariantInfo[] = [];
  const missingGroups: VariantGroup[] = [];
  const unavailable: VariantOption[] = [];
  let priceDelta = 0;

  for (const group of groups) {
    const option = group.options.find((candidate) => candidate.id === selected[group.id]);
    if (!option) {
      if (group.required) missingGroups.push(group);
      continue;
    }
    if (!option.inStock) unavailable.push(option);
    priceDelta += option.priceDelta;
    variants.push({ groupId: group.id, groupName: group.name, optionId: option.id, label: option.label });
  }
  return { variants, priceDelta, missingGroups, unavailable };
}

/**
 * Unit price and MRP after a variant price delta. The MRP scales with the price so the
 * discount percentage stays the same across variants.
 */
export function priceWithVariants(product: Pick<Product, 'price' | 'mrp'>, priceDelta: number) {
  if (!priceDelta) return { price: product.price, mrp: product.mrp };
  const price = product.price + priceDelta;
  const mrp = product.mrp > product.price ? Math.round((price * product.mrp) / product.price) : price;
  return { price, mrp };
}

/**
 * Initial selection for the product page: the first in-stock option of every colour/option
 * group. Sizes are left for the shopper to pick deliberately.
 */
export function defaultVariantSelection(groups: VariantGroup[]): SelectedVariants {
  const selection: SelectedVariants = {};
  for (const group of groups) {
    if (group.kind === 'size') continue;
    const option = group.options.find((candidate) => candidate.inStock);
    if (option) selection[group.id] = option.id;
  }
  return selection;
}

/** Highest quantity a shopper may add for a product. */
export function maxPurchasableQuantity(stock: number): number {
  return Math.max(0, Math.min(stock, COMMERCE.maxQuantityPerItem));
}

export type StockState = 'out_of_stock' | 'low_stock' | 'in_stock';

export function stockState(stock: number): StockState {
  if (stock <= 0) return 'out_of_stock';
  if (stock <= COMMERCE.lowStockThreshold) return 'low_stock';
  return 'in_stock';
}

/** "Size: M · Colour: Navy" */
export function describeVariants(variants: SelectedVariantInfo[]): string {
  return variants.map((variant) => `${variant.groupName}: ${variant.label}`).join(' · ');
}
