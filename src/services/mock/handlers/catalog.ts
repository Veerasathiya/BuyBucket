import { ENDPOINTS } from '@/services/api/endpoints';
import type {
  HomeFeed,
  ProductCollection,
  ProductSort,
  Review,
  ReviewPage,
  ReviewSort,
  StarRating,
} from '@/types';
import { createId, createRandom } from '@/utils/random';
import { reviewSchema } from '@/utils/validation';

import {
  CATEGORIES,
  PRODUCTS,
  TRENDING_SEARCHES,
  findProduct,
  getBanners,
  getFacets,
  getGeneratedReviews,
  getRecommended,
  getRelated,
  getSuggestions,
  queryProducts,
  ratingBreakdown,
  toSummary,
  type CatalogQuery,
} from '../catalog';
import { getDb, requireUser, userData } from '../db';
import { orderStatus } from '../orders';
import { notFound, paginate, route, type QueryValue } from '../router';
import { DAY } from '../utils';
import { conflict, iso, queryList, queryNumber, validateBody } from './helpers';

const COLLECTIONS: ProductCollection[] = ['trending', 'bestsellers', 'new', 'recommended', 'deals'];
const SORTS: ProductSort[] = ['relevance', 'popularity', 'price_asc', 'price_desc', 'newest', 'rating', 'discount'];
const REVIEW_SORTS: ReviewSort[] = ['helpful', 'recent', 'rating_desc', 'rating_asc'];

function parseCatalogQuery(query: Record<string, QueryValue>): CatalogQuery {
  return {
    q: query.q?.trim() || undefined,
    categoryId: query.categoryId || undefined,
    subcategoryId: query.subcategoryId || undefined,
    collection: COLLECTIONS.find((collection) => collection === query.collection),
    ids: queryList(query.ids),
    brands: queryList(query.brands),
    minPrice: queryNumber(query.minPrice),
    maxPrice: queryNumber(query.maxPrice),
    minRating: queryNumber(query.minRating),
    minDiscount: queryNumber(query.minDiscount),
    inStockOnly: query.inStockOnly === 'true',
    sort: SORTS.find((sort) => sort === query.sort),
    recent: queryList(query.recent),
  };
}

route('GET', ENDPOINTS.home, ({ query, now }): HomeFeed => {
  const recent = queryList(query.recent) ?? [];
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  // Deals rotate every day.
  const dayNumber = Math.floor((now - new Date(now).getTimezoneOffset() * 60_000) / DAY);
  const dealPool = PRODUCTS.filter((product) => product.discountPercent >= 35 && product.stock > 0);
  const deals = createRandom(dayNumber)
    .shuffle(dealPool)
    .slice(0, 10)
    .sort((a, b) => b.discountPercent - a.discountPercent);

  return {
    banners: getBanners(),
    deals: { endsAt: midnight.toISOString(), products: deals.map(toSummary) },
    trending: queryProducts({ collection: 'trending' }).slice(0, 12).map(toSummary),
    bestSellers: queryProducts({ collection: 'bestsellers', sort: 'popularity' }).slice(0, 12).map(toSummary),
    newArrivals: queryProducts({ collection: 'new', sort: 'newest' }).slice(0, 12).map(toSummary),
    recommended: getRecommended(recent, 12).map(toSummary),
  };
});

route('GET', ENDPOINTS.categories, () => CATEGORIES);

route('GET', ENDPOINTS.products.list, ({ query }) => {
  const page = paginate(queryProducts(parseCatalogQuery(query)), query, 20);
  return { ...page, items: page.items.map(toSummary) };
});

// Must be registered before `/products/:id`.
route('GET', ENDPOINTS.products.facets, ({ query }) => getFacets(parseCatalogQuery(query)));

route('GET', '/products/:id', ({ params }) => findProduct(params.id) ?? notFound('Product'));

route('GET', '/products/:id/related', ({ params }) => {
  const product = findProduct(params.id) ?? notFound('Product');
  return getRelated(product, 12).map(toSummary);
});

/* ---------------------------------------------------------------------------------------------
 * Reviews
 * -------------------------------------------------------------------------------------------*/

function withVotes(review: Review): Review {
  const extra = getDb().helpfulVotes[review.id] ?? 0;
  return extra ? { ...review, helpfulCount: review.helpfulCount + extra } : review;
}

function shopperReviews(productId: string): Review[] {
  return getDb()
    .reviews.filter((review) => review.productId === productId)
    .map(({ userId: _userId, ...review }) => review);
}

function findReview(reviewId: string): Review | undefined {
  const db = getDb();
  const own = db.reviews.find((review) => review.id === reviewId);
  if (own) {
    const { userId: _userId, ...review } = own;
    return review;
  }
  // Generated review ids look like `rev_<productId>_<index>`.
  const productId = reviewId.split('_')[1];
  const product = productId ? findProduct(productId) : undefined;
  return product ? getGeneratedReviews(product, db.createdAt).find((review) => review.id === reviewId) : undefined;
}

route('GET', '/products/:id/reviews', ({ params, query }): ReviewPage => {
  const product = findProduct(params.id) ?? notFound('Product');
  const own = shopperReviews(product.id);
  const all = [...own, ...getGeneratedReviews(product, getDb().createdAt)].map(withVotes);

  const rating = queryNumber(query.rating);
  const filtered = rating ? all.filter((review) => review.rating === rating) : all;
  const sort = REVIEW_SORTS.find((candidate) => candidate === query.sort) ?? 'helpful';
  const sorted = [...filtered].sort((a, b) => {
    switch (sort) {
      case 'recent':
        return b.createdAt.localeCompare(a.createdAt);
      case 'rating_desc':
        return b.rating - a.rating || b.createdAt.localeCompare(a.createdAt);
      case 'rating_asc':
        return a.rating - b.rating || b.createdAt.localeCompare(a.createdAt);
      default:
        return b.helpfulCount - a.helpfulCount || b.createdAt.localeCompare(a.createdAt);
    }
  });

  const breakdown = ratingBreakdown(product);
  own.forEach((review) => {
    breakdown[review.rating as StarRating] += 1;
  });
  const ratingCount = product.ratingCount + own.length;
  const ratingSum = product.rating * product.ratingCount + own.reduce((sum, review) => sum + review.rating, 0);

  return {
    ...paginate(sorted, query, 10),
    summary: {
      average: Math.round((ratingSum / Math.max(1, ratingCount)) * 10) / 10,
      ratingCount,
      reviewCount: all.length,
      breakdown,
    },
  };
});

route(
  'POST',
  '/products/:id/reviews',
  ({ params, body, userId, now }): Review => {
    const product = findProduct(params.id) ?? notFound('Product');
    const input = validateBody(reviewSchema, body);
    const db = getDb();
    if (db.reviews.some((review) => review.productId === product.id && review.userId === userId)) {
      conflict('ALREADY_REVIEWED', 'You have already reviewed this product.');
    }
    const purchased = userData(userId).orders.some(
      (order) =>
        order.items.some((item) => item.productId === product.id) &&
        ['delivered', 'return_requested', 'returned'].includes(orderStatus(order, now))
    );
    const review: Review = {
      id: createId('rev_u'),
      productId: product.id,
      userName: requireUser(userId).name,
      rating: input.rating,
      title: input.title,
      comment: input.comment,
      createdAt: iso(now),
      verifiedPurchase: purchased,
      helpfulCount: 0,
    };
    db.reviews.unshift({ ...review, userId });
    return review;
  },
  { auth: true }
);

route(
  'POST',
  '/reviews/:id/helpful',
  ({ params, userId }): Review => {
    const review = findReview(params.id) ?? notFound('Review');
    const db = getDb();
    const data = userData(userId);
    // Voting is idempotent: one vote per shopper per review.
    if (!data.helpfulReviewIds.includes(review.id)) {
      data.helpfulReviewIds.push(review.id);
      db.helpfulVotes[review.id] = (db.helpfulVotes[review.id] ?? 0) + 1;
    }
    return withVotes(review);
  },
  { auth: true }
);

/* ---------------------------------------------------------------------------------------------
 * Search
 * -------------------------------------------------------------------------------------------*/

route('GET', ENDPOINTS.search.suggestions, ({ query }) => getSuggestions(query.q ?? ''));

route('GET', ENDPOINTS.search.trending, () => TRENDING_SEARCHES);
