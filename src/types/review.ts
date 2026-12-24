import type { Paginated } from './api';

export interface Review {
  id: string;
  productId: string;
  userName: string;
  rating: number;
  title: string;
  comment: string;
  createdAt: string;
  verifiedPurchase: boolean;
  helpfulCount: number;
}

export type StarRating = 1 | 2 | 3 | 4 | 5;

export interface ReviewSummary {
  average: number;
  ratingCount: number;
  reviewCount: number;
  /** Number of ratings per star value. */
  breakdown: Record<StarRating, number>;
}

export type ReviewSort = 'helpful' | 'recent' | 'rating_desc' | 'rating_asc';

export interface ReviewQuery {
  rating?: number;
  sort?: ReviewSort;
  page?: number;
  limit?: number;
}

export interface ReviewPage extends Paginated<Review> {
  summary: ReviewSummary;
}

export interface CreateReviewInput {
  rating: number;
  title: string;
  comment: string;
}
