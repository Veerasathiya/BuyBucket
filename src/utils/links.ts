import type { Href } from 'expo-router';

import type { BannerLink, ProductCollection } from '@/types';

export const COLLECTION_TITLES: Record<ProductCollection, string> = {
  trending: 'Trending now',
  bestsellers: 'Best sellers',
  new: 'New arrivals',
  recommended: 'Recommended for you',
  deals: 'Deals of the Day',
};

export interface ProductListParams {
  q?: string;
  categoryId?: string;
  subcategoryId?: string;
  collection?: ProductCollection;
  /** Screen title override. */
  title?: string;
}

function toQueryString(params: Record<string, string | undefined>): string {
  return Object.entries(params)
    .filter((entry): entry is [string, string] => Boolean(entry[1]))
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
    .join('&');
}

/** Link to the product listing screen. */
export function productListHref(params: ProductListParams): Href {
  const query = toQueryString({ ...params });
  return (query ? `/products?${query}` : '/products') as Href;
}

export function productHref(productId: string): Href {
  return `/product/${productId}`;
}

/** Where a home banner leads. */
export function bannerHref(link: BannerLink): Href {
  switch (link.type) {
    case 'collection':
      return productListHref({ collection: link.collection, title: link.title });
    case 'category':
      return productListHref({ categoryId: link.categoryId });
    case 'product':
      return productHref(link.productId);
    case 'search':
      return productListHref({ q: link.query });
  }
}
