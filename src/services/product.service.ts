import type {
  Category,
  HomeFeed,
  Paginated,
  Product,
  ProductFacets,
  ProductQuery,
  ProductSummary,
  SearchSuggestion,
} from '@/types';

import { http } from './api/client';
import { ENDPOINTS } from './api/endpoints';

/** Serializes a product query into flat query-string params. */
function toParams(query: ProductQuery): Record<string, string | number | boolean> {
  const params: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') continue;
    if (Array.isArray(value)) {
      if (value.length) params[key] = value.join(',');
    } else {
      params[key] = value as string | number | boolean;
    }
  }
  return params;
}

export const productService = {
  getHomeFeed: (recentlyViewed: string[]) =>
    http.get<HomeFeed>(ENDPOINTS.home, { params: { recent: recentlyViewed.join(',') } }),

  getProducts: (query: ProductQuery) =>
    http.get<Paginated<ProductSummary>>(ENDPOINTS.products.list, { params: toParams(query) }),

  getFacets: (query: Pick<ProductQuery, 'q' | 'categoryId' | 'subcategoryId' | 'collection'>) =>
    http.get<ProductFacets>(ENDPOINTS.products.facets, { params: toParams(query) }),

  getProduct: (id: string) => http.get<Product>(ENDPOINTS.products.detail(id)),

  getRelated: (id: string) => http.get<ProductSummary[]>(ENDPOINTS.products.related(id)),

  getSuggestions: (q: string) =>
    http.get<SearchSuggestion[]>(ENDPOINTS.search.suggestions, { params: { q } }),

  getTrendingSearches: () => http.get<string[]>(ENDPOINTS.search.trending),
};

export const categoryService = {
  getCategories: () => http.get<Category[]>(ENDPOINTS.categories),
};
