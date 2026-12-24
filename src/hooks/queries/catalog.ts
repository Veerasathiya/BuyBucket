import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { cartService } from '@/services/cart.service';
import { addressService } from '@/services/address.service';
import { categoryService, productService } from '@/services/product.service';
import { queryKeys } from '@/services/query/keys';
import { useRecentlyViewedStore } from '@/store/historyStore';
import type { ProductQuery } from '@/types';
import { PATTERNS } from '@/utils/validation';

const PAGE_SIZE = 20;

export function useHomeFeed() {
  const recentIds = useRecentlyViewedStore((state) => state.productIds);
  const recent = recentIds.slice(0, 6);
  return useQuery({
    queryKey: queryKeys.home(recent),
    queryFn: () => productService.getHomeFeed(recent),
    placeholderData: keepPreviousData,
  });
}

export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories(),
    queryFn: categoryService.getCategories,
    staleTime: 30 * 60_000,
  });
}

/** Paginated product list for listings and search results. */
export function useProductList(query: ProductQuery, enabled = true) {
  return useInfiniteQuery({
    queryKey: queryKeys.products(query),
    queryFn: ({ pageParam }) => productService.getProducts({ ...query, page: pageParam, limit: PAGE_SIZE }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.page + 1 : undefined),
    placeholderData: keepPreviousData,
    enabled,
  });
}

/** Products by id, in the given order (e.g. recently viewed). */
export function useProductsByIds(ids: string[]) {
  return useQuery({
    queryKey: queryKeys.products({ ids }),
    queryFn: async () => (await productService.getProducts({ ids, limit: Math.max(1, ids.length) })).items,
    enabled: ids.length > 0,
    placeholderData: keepPreviousData,
  });
}

export function useProductFacets(query: Pick<ProductQuery, 'q' | 'categoryId' | 'subcategoryId' | 'collection'>) {
  return useQuery({
    queryKey: queryKeys.facets(query),
    queryFn: () => productService.getFacets(query),
    staleTime: 5 * 60_000,
  });
}

export function useProduct(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.product(id ?? ''),
    queryFn: () => productService.getProduct(id ?? ''),
    enabled: Boolean(id),
  });
}

export function useRelatedProducts(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.related(id ?? ''),
    queryFn: () => productService.getRelated(id ?? ''),
    enabled: Boolean(id),
    staleTime: 5 * 60_000,
  });
}

export function useSearchSuggestions(term: string) {
  const q = term.trim();
  return useQuery({
    queryKey: queryKeys.suggestions(q.toLowerCase()),
    queryFn: () => productService.getSuggestions(q),
    enabled: q.length >= 2,
    staleTime: 5 * 60_000,
    placeholderData: keepPreviousData,
  });
}

export function useTrendingSearches() {
  return useQuery({
    queryKey: queryKeys.trendingSearches(),
    queryFn: productService.getTrendingSearches,
    staleTime: 30 * 60_000,
  });
}

export function useCoupons() {
  return useQuery({ queryKey: queryKeys.coupons(), queryFn: cartService.getCoupons, staleTime: 10 * 60_000 });
}

export function useDeliveryEstimate(pincode: string | undefined) {
  const valid = Boolean(pincode && PATTERNS.pincode.test(pincode));
  return useQuery({
    queryKey: queryKeys.deliveryEstimate(pincode ?? ''),
    queryFn: () => addressService.estimateDelivery(pincode ?? ''),
    enabled: valid,
    staleTime: 60 * 60_000,
  });
}
