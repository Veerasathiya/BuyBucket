import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, ScrollView, StyleSheet, View } from 'react-native';

import { RatingSummary } from '@/components/product/RatingSummary';
import { ReviewCard } from '@/components/product/ReviewCard';
import { Button, Chip, EmptyState, ErrorState, Screen, Skeleton } from '@/components/ui';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import { useMarkReviewHelpful, useReviews } from '@/hooks/queries/reviews';
import { toApiError } from '@/services/api/errors';
import type { ReviewSort } from '@/types';

const SORTS: { value: ReviewSort; label: string }[] = [
  { value: 'helpful', label: 'Most helpful' },
  { value: 'recent', label: 'Newest' },
  { value: 'rating_desc', label: 'Highest rated' },
  { value: 'rating_asc', label: 'Lowest rated' },
];
const STARS = [5, 4, 3, 2, 1];

export default function ReviewsScreen() {
  const { productId } = useLocalSearchParams<{ productId: string }>();
  const { colors } = useTheme();
  const toast = useToast();
  const [sort, setSort] = useState<ReviewSort>('helpful');
  const [rating, setRating] = useState<number | undefined>();
  const reviews = useReviews(productId, { sort, rating });
  const markHelpful = useMarkReviewHelpful(productId);

  const items = reviews.data?.pages.flatMap((page) => page.items) ?? [];
  const summary = reviews.data?.pages[0]?.summary;

  const writeReview = () => router.push({ pathname: '/write-review', params: { productId } });

  return (
    <Screen background="backgroundAlt">
      <Stack.Screen options={{ title: 'Ratings & Reviews' }} />
      {reviews.isError && !reviews.data ? (
        <ErrorState error={reviews.error} onRetry={() => reviews.refetch()} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.content}
          ListHeaderComponent={
            <View style={styles.header}>
              <View style={[styles.summaryCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                {summary ? <RatingSummary summary={summary} /> : <Skeleton height={110} radius={12} />}
                <Button title="Write a review" variant="outline" icon="create-outline" onPress={writeReview} />
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                {SORTS.map((option) => (
                  <Chip key={option.value} label={option.label} selected={sort === option.value} onPress={() => setSort(option.value)} size="sm" />
                ))}
              </ScrollView>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                <Chip label="All stars" selected={!rating} onPress={() => setRating(undefined)} size="sm" />
                {STARS.map((star) => (
                  <Chip
                    key={star}
                    label={`${star}★`}
                    count={summary?.breakdown[star as 1 | 2 | 3 | 4 | 5]}
                    selected={rating === star}
                    onPress={() => setRating(rating === star ? undefined : star)}
                    size="sm"
                  />
                ))}
              </ScrollView>
            </View>
          }
          renderItem={({ item }) => (
            <View style={[styles.reviewWrap, { backgroundColor: colors.surface }]}>
              <ReviewCard
                review={item}
                clampLines={6}
                onHelpful={(reviewId) =>
                  markHelpful.mutate(reviewId, {
                    onError: (error) => toast.show({ message: toApiError(error).message, type: 'error' }),
                  })
                }
              />
            </View>
          )}
          onEndReached={() => {
            if (reviews.hasNextPage && !reviews.isFetchingNextPage) reviews.fetchNextPage();
          }}
          onEndReachedThreshold={0.5}
          ListEmptyComponent={
            reviews.isPending ? (
              <View style={styles.loading}>
                <Skeleton height={120} radius={12} />
                <Skeleton height={120} radius={12} />
              </View>
            ) : (
              <EmptyState
                icon="chatbubbles-outline"
                title={rating ? `No ${rating}★ reviews yet` : 'No reviews yet'}
                message="Bought this product? Share your experience to help other shoppers."
                actionLabel="Write a review"
                onAction={writeReview}
                compact
              />
            )
          }
          ListFooterComponent={reviews.isFetchingNextPage ? <ActivityIndicator style={styles.footer} color={colors.primary} /> : undefined}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 16,
    gap: 12,
  },
  header: {
    gap: 12,
  },
  summaryCard: {
    padding: 16,
    gap: 16,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  chips: {
    gap: 8,
  },
  reviewWrap: {
    borderRadius: 16,
  },
  loading: {
    gap: 12,
  },
  footer: {
    paddingVertical: 16,
  },
});
