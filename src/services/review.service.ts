import type { CreateReviewInput, Review, ReviewPage, ReviewQuery } from '@/types';

import { http } from './api/client';
import { ENDPOINTS } from './api/endpoints';

export const reviewService = {
  getReviews: (productId: string, query: ReviewQuery = {}) =>
    http.get<ReviewPage>(ENDPOINTS.products.reviews(productId), { params: query }),

  createReview: (productId: string, input: CreateReviewInput) =>
    http.post<Review>(ENDPOINTS.products.reviews(productId), input),

  markHelpful: (reviewId: string) => http.post<Review>(ENDPOINTS.reviews.helpful(reviewId)),
};
