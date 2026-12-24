import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/services/query/keys';
import { reviewService } from '@/services/review.service';
import type { CreateReviewInput, ReviewQuery } from '@/types';

export function useReviews(productId: string, query: Omit<ReviewQuery, 'page' | 'limit'>) {
  return useInfiniteQuery({
    queryKey: queryKeys.reviews(productId, query),
    queryFn: ({ pageParam }) => reviewService.getReviews(productId, { ...query, page: pageParam, limit: 10 }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.page + 1 : undefined),
    enabled: Boolean(productId),
  });
}

/** Rating summary and the top reviews shown on the product page. */
export function useReviewHighlights(productId: string | undefined) {
  const query = { sort: 'helpful', limit: 3 } as const;
  return useQuery({
    queryKey: queryKeys.reviews(productId ?? '', query),
    queryFn: () => reviewService.getReviews(productId ?? '', query),
    enabled: Boolean(productId),
  });
}

export function useCreateReview(productId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateReviewInput) => reviewService.createReview(productId, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.reviews(productId) }),
  });
}

export function useMarkReviewHelpful(productId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (reviewId: string) => reviewService.markHelpful(reviewId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.reviews(productId) }),
  });
}
