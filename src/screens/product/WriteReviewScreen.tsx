import { zodResolver } from '@hookform/resolvers/zod';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

import { FormError } from '@/components/auth/AuthParts';
import {
  Button,
  EmptyState,
  FormScrollView,
  FormTextField,
  RemoteImage,
  Screen,
  Skeleton,
  StarRatingInput,
  Text,
} from '@/components/ui';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import { useProduct } from '@/hooks/queries/catalog';
import { useCreateReview } from '@/hooks/queries/reviews';
import { useHeaderHeight } from '@/navigation/useHeaderHeight';
import { toApiError } from '@/services/api/errors';
import { applyServerErrors } from '@/utils/forms';
import { haptics } from '@/utils/haptics';
import { reviewSchema, type ReviewFormValues } from '@/utils/validation';

const LABELS = ['', 'Terrible', 'Bad', 'Okay', 'Good', 'Excellent'];

export default function WriteReviewScreen() {
  const { productId } = useLocalSearchParams<{ productId?: string }>();
  const { colors, radius } = useTheme();
  const toast = useToast();
  const headerHeight = useHeaderHeight();
  const product = useProduct(productId);
  const createReview = useCreateReview(productId ?? '');
  const [formError, setFormError] = useState<string>();
  const { control, handleSubmit, setError } = useForm<ReviewFormValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { rating: 0, title: '', comment: '' },
    mode: 'onTouched',
  });

  if (!productId) {
    return (
      <Screen>
        <EmptyState icon="alert-circle-outline" title="Product not found" actionLabel="Go back" onAction={() => router.back()} />
      </Screen>
    );
  }

  const onSubmit = handleSubmit((values) => {
    setFormError(undefined);
    createReview.mutate(
      { rating: values.rating, title: values.title.trim(), comment: values.comment.trim() },
      {
        onSuccess: (review) => {
          haptics.success();
          toast.show({
            message: review.verifiedPurchase ? 'Thanks! Your verified review is live.' : 'Thanks for your review!',
            type: 'success',
          });
          router.back();
        },
        onError: (error) => {
          haptics.error();
          const apiError = toApiError(error);
          setFormError(apiError.code === 'ALREADY_REVIEWED' ? apiError.message : applyServerErrors(error, setError, ['rating', 'title', 'comment']));
        },
      }
    );
  });

  return (
    <Screen>
      <FormScrollView
        headerOffset={headerHeight}
        contentContainerStyle={styles.content}
        footer={<Button title="Submit review" size="lg" fullWidth onPress={onSubmit} loading={createReview.isPending} />}>
        <View style={[styles.product, { backgroundColor: colors.surfaceMuted, borderRadius: radius.lg }]}>
          {product.data ? (
            <>
              <View style={[styles.thumb, { backgroundColor: colors.imageWell, borderRadius: radius.md }]}>
                <RemoteImage uri={product.data.thumbnail} style={styles.flex} />
              </View>
              <View style={styles.flex}>
                <Text variant="small" color="textSecondary">
                  {product.data.brand}
                </Text>
                <Text variant="captionMedium" numberOfLines={2}>
                  {product.data.title}
                </Text>
              </View>
            </>
          ) : (
            <Skeleton height={56} />
          )}
        </View>

        <Controller
          control={control}
          name="rating"
          render={({ field, fieldState }) => (
            <View style={styles.rating}>
              <Text variant="title">How would you rate it?</Text>
              <StarRatingInput value={field.value} onChange={field.onChange} />
              <Text variant="captionMedium" color={fieldState.error ? 'danger' : 'textSecondary'}>
                {fieldState.error?.message ?? (LABELS[field.value] || 'Tap a star to rate')}
              </Text>
            </View>
          )}
        />

        <FormTextField
          control={control}
          name="title"
          label="Review title"
          placeholder="Sum it up in a few words"
          maxLength={60}
          showCount
        />
        <FormTextField
          control={control}
          name="comment"
          label="Your review"
          placeholder="What did you like or dislike? How did you use it?"
          multiline
          maxLength={1000}
          showCount
          hint="Please don't include personal details such as phone numbers."
        />
        <FormError message={formError} />
      </FormScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 20,
  },
  product: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
  },
  thumb: {
    width: 56,
    height: 56,
    padding: 6,
  },
  flex: {
    flex: 1,
  },
  rating: {
    alignItems: 'center',
    gap: 10,
  },
});
