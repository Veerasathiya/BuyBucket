import { createURL } from 'expo-linking';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DeliveryCheck } from '@/components/product/DeliveryCheck';
import { ImageGallery } from '@/components/product/ImageGallery';
import { ProductCarousel } from '@/components/product/ProductCarousel';
import { RatingSummary } from '@/components/product/RatingSummary';
import { ReviewCard } from '@/components/product/ReviewCard';
import { VariantSelector } from '@/components/product/VariantSelector';
import { WishlistButton } from '@/components/product/WishlistButton';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  Icon,
  IconButton,
  PriceTag,
  QuantityStepper,
  RatingBadge,
  Screen,
  Skeleton,
  Text,
} from '@/components/ui';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import { useCoupons, useProduct, useRelatedProducts } from '@/hooks/queries/catalog';
import { useMarkReviewHelpful, useReviewHighlights } from '@/hooks/queries/reviews';
import { useCartActions } from '@/hooks/useCartActions';
import { openTab } from '@/navigation/tabs';
import { toApiError } from '@/services/api/errors';
import { buildCartKey, selectCartCount, useCartStore } from '@/store/cartStore';
import { useCheckoutStore } from '@/store/checkoutStore';
import { useRecentlyViewedStore } from '@/store/historyStore';
import type { CheckoutLine, Product, SelectedVariants } from '@/types';
import { formatCompactNumber, formatNumber, formatPrice, pluralize } from '@/utils/format';
import { productListHref } from '@/utils/links';
import {
  defaultVariantSelection,
  maxPurchasableQuantity,
  priceWithVariants,
  resolveVariants,
  stockState,
} from '@/utils/product';

function Section({ title, right, children }: { title?: string; right?: ReactNode; children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.section, { backgroundColor: colors.surface }]}>
      {title ? (
        <View style={styles.sectionHeader}>
          <Text variant="h3" accessibilityRole="header" style={styles.flex}>
            {title}
          </Text>
          {right}
        </View>
      ) : null}
      {children}
    </View>
  );
}

function LoadingSkeleton() {
  return (
    <ScrollView scrollEnabled={false}>
      <Skeleton height={360} radius={0} />
      <View style={styles.skeletonBody}>
        <Skeleton width="30%" height={12} />
        <Skeleton width="90%" height={20} />
        <Skeleton width="60%" height={20} />
        <Skeleton width="40%" height={28} />
        <Skeleton height={80} radius={12} />
        <Skeleton height={120} radius={12} />
      </View>
    </ScrollView>
  );
}

const BADGE_LABELS = { bestseller: 'Bestseller', trending: 'Trending', new: 'New arrival', deal: 'Deal of the day' } as const;

function ProductDetails({ product }: { product: Product }) {
  const { colors, radius, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { addToCart } = useCartActions();
  const startBuyNow = useCheckoutStore((state) => state.startBuyNow);
  const related = useRelatedProducts(product.id);
  const reviews = useReviewHighlights(product.id);
  const markHelpful = useMarkReviewHelpful(product.id);
  const { data: coupons } = useCoupons();

  const scrollRef = useRef<ScrollViewInstance>(null);
  const [variantsY, setVariantsY] = useState(0);
  const [selection, setSelection] = useState<SelectedVariants>(() => defaultVariantSelection(product.variants));
  const [quantity, setQuantity] = useState(1);
  const [showErrors, setShowErrors] = useState(false);
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);

  const resolution = resolveVariants(product.variants, selection);
  const { price, mrp } = priceWithVariants(product, resolution.priceDelta);
  const stock = stockState(product.stock);
  const soldOut = stock === 'out_of_stock';
  const maxQuantity = Math.max(1, maxPurchasableQuantity(product.stock));
  const effectiveQuantity = Math.min(quantity, maxQuantity);
  const summary = reviews.data?.summary;

  const select = (groupId: string, optionId: string) => {
    setSelection((current) => ({ ...current, [groupId]: optionId }));
  };

  /** Returns a purchasable line, or explains what is missing. */
  const buildLine = (): CheckoutLine | null => {
    if (resolution.missingGroups.length) {
      setShowErrors(true);
      scrollRef.current?.scrollTo({ y: Math.max(0, variantsY - 80), animated: true });
      toast.show({ message: `Please select a ${resolution.missingGroups[0].name.toLowerCase()}`, type: 'info' });
      return null;
    }
    if (resolution.unavailable.length) {
      toast.show({ message: `${resolution.unavailable[0].label} is out of stock. Choose another option.`, type: 'info' });
      return null;
    }
    return {
      productId: product.id,
      title: product.title,
      brand: product.brand,
      image: product.thumbnail,
      price,
      mrp,
      quantity: effectiveQuantity,
      gstRate: product.gstRate,
      variants: resolution.variants,
    };
  };

  const onAddToCart = () => {
    const line = buildLine();
    if (line) addToCart(line, product.stock);
  };

  const onBuyNow = () => {
    const line = buildLine();
    if (!line) return;
    startBuyNow({
      ...line,
      key: buildCartKey(line.productId, line.variants),
      maxQuantity,
    });
    router.push('/checkout');
  };

  const onShare = () => {
    Share.share({
      title: product.title,
      message: `${product.brand} ${product.title} for ${formatPrice(price)} on BuyBucket\n${createURL(`/product/${product.id}`)}`,
    }).catch(() => {});
  };

  const visibleBadges = product.badges.filter((badge) => badge !== 'deal' || product.discountPercent >= 40);

  return (
    <>
      <Stack.Screen
        options={{
          title: '',
          headerRight: () => <HeaderActions onShare={onShare} />,
        }}
      />
      <ScrollView ref={scrollRef} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <ImageGallery
          images={product.images}
          title={product.title}
          onOpen={(index) => router.push({ pathname: '/gallery', params: { productId: product.id, index: String(index) } })}
        />

        <Section>
          <Pressable onPress={() => router.push(productListHref({ q: product.brand }))} accessibilityRole="link" hitSlop={6}>
            <Text variant="captionMedium" color="primary">
              {product.brand}
            </Text>
          </Pressable>
          <Text variant="h2">{product.title}</Text>
          {visibleBadges.length ? (
            <View style={styles.badges}>
              {visibleBadges.map((badge) => (
                <Badge key={badge} label={BADGE_LABELS[badge]} tone={badge === 'deal' ? 'danger' : badge === 'bestseller' ? 'accent' : 'primary'} />
              ))}
            </View>
          ) : null}
          <Pressable
            onPress={() => router.push(`/reviews/${product.id}`)}
            style={styles.ratingRow}
            accessibilityRole="button"
            accessibilityLabel={`Rated ${product.rating} out of 5 by ${formatNumber(product.ratingCount)} shoppers. See reviews`}>
            <RatingBadge value={product.rating} size="md" />
            <Text variant="caption" color="textSecondary">
              {formatCompactNumber(product.ratingCount)} ratings · {formatNumber(product.reviewCount)} reviews
            </Text>
            <Icon name="chevron-forward" size={14} color="textMuted" />
          </Pressable>
          <PriceTag price={price} mrp={mrp} size="lg" />
          <Text variant="small" color="textSecondary">
            + {Math.round(product.gstRate * 100)}% GST, added at checkout
          </Text>
          {soldOut ? (
            <Badge label="Currently out of stock" tone="danger" icon="alert-circle" size="md" />
          ) : stock === 'low_stock' ? (
            <Text variant="captionMedium" color="warning">
              Hurry, only {product.stock} left!
            </Text>
          ) : (
            <Text variant="captionMedium" color="success">
              In stock
            </Text>
          )}
        </Section>

        {coupons?.length ? (
          <Section
            title="Available offers"
            right={
              <Pressable onPress={() => router.push('/coupons')} hitSlop={8} accessibilityRole="button">
                <Text variant="captionMedium" color="primary">
                  View all
                </Text>
              </Pressable>
            }>
            {coupons.slice(0, 3).map((coupon) => (
              <View key={coupon.code} style={styles.offer}>
                <Icon name="pricetag" size={16} color="success" />
                <Text variant="caption" style={styles.flex}>
                  <Text variant="captionMedium">{coupon.code}</Text> · {coupon.description}
                </Text>
              </View>
            ))}
          </Section>
        ) : null}

        {product.variants.length ? (
          <View onLayout={(event) => setVariantsY(event.nativeEvent.layout.y)}>
            <Section title="Choose options">
              <VariantSelector
                groups={product.variants}
                selected={selection}
                onSelect={select}
                missingGroupIds={showErrors ? resolution.missingGroups.map((group) => group.id) : []}
              />
            </Section>
          </View>
        ) : null}

        {!soldOut ? (
          <Section>
            <View style={styles.quantityRow}>
              <View style={styles.flex}>
                <Text variant="bodySemibold">Quantity</Text>
                <Text variant="small" color="textSecondary">
                  Max {maxQuantity} per order
                </Text>
              </View>
              <QuantityStepper
                value={effectiveQuantity}
                max={maxQuantity}
                onChange={setQuantity}
                onLimitReached={() => toast.show({ message: `You can buy up to ${maxQuantity} of this item`, type: 'info' })}
              />
            </View>
          </Section>
        ) : null}

        <Section title="Delivery & services">
          <DeliveryCheck product={{ codAvailable: product.codAvailable, returnDays: product.returnDays, price }} />
        </Section>

        {product.highlights.length ? (
          <Section title="Highlights">
            {product.highlights.map((highlight) => (
              <View key={highlight} style={styles.bullet}>
                <View style={[styles.dot, { backgroundColor: colors.primary }]} />
                <Text variant="caption" style={styles.flex}>
                  {highlight}
                </Text>
              </View>
            ))}
          </Section>
        ) : null}

        <Section title="Description">
          <Text variant="caption" color="textSecondary" numberOfLines={descriptionExpanded ? undefined : 4}>
            {product.description}
          </Text>
          <Pressable onPress={() => setDescriptionExpanded((value) => !value)} hitSlop={8} accessibilityRole="button">
            <Text variant="captionMedium" color="primary">
              {descriptionExpanded ? 'Show less' : 'Read more'}
            </Text>
          </Pressable>
        </Section>

        {product.specifications.length ? (
          <Section title="Specifications">
            <View style={[styles.specs, { borderColor: colors.border, borderRadius: radius.md }]}>
              {product.specifications.map((spec, index) => (
                <View
                  key={spec.label}
                  style={[
                    styles.specRow,
                    index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
                    index % 2 === 0 && { backgroundColor: colors.surfaceMuted },
                  ]}>
                  <Text variant="small" color="textSecondary" style={styles.specLabel}>
                    {spec.label}
                  </Text>
                  <Text variant="small" style={styles.flex}>
                    {spec.value}
                  </Text>
                </View>
              ))}
            </View>
          </Section>
        ) : null}

        <Section title="Seller & warranty">
          <View style={styles.bullet}>
            <Icon name="storefront-outline" size={18} color="textSecondary" />
            <Text variant="caption" style={styles.flex}>
              Sold by <Text variant="captionMedium">{product.seller.name}</Text> · {product.seller.rating.toFixed(1)}★ seller rating
            </Text>
          </View>
          <View style={styles.bullet}>
            <Icon name="shield-checkmark-outline" size={18} color="textSecondary" />
            <Text variant="caption" style={styles.flex}>
              {product.warranty}
            </Text>
          </View>
          <View style={styles.bullet}>
            <Icon name="refresh-outline" size={18} color="textSecondary" />
            <Text variant="caption" style={styles.flex}>
              {product.returnDays > 0 ? `${product.returnDays}-day return or replacement` : 'Not returnable'}
            </Text>
          </View>
        </Section>

        <Section
          title="Ratings & reviews"
          right={
            <Pressable
              onPress={() => router.push({ pathname: '/write-review', params: { productId: product.id } })}
              hitSlop={8}
              accessibilityRole="button">
              <Text variant="captionMedium" color="primary">
                Write a review
              </Text>
            </Pressable>
          }>
          {reviews.isPending ? (
            <Skeleton height={110} radius={12} />
          ) : reviews.isError ? (
            <ErrorState error={reviews.error} onRetry={() => reviews.refetch()} compact />
          ) : summary ? (
            <>
              <RatingSummary summary={summary} />
              {reviews.data.items.map((review) => (
                <ReviewCard
                  key={review.id}
                  review={review}
                  onHelpful={(reviewId) =>
                    markHelpful.mutate(reviewId, {
                      onError: (error) => toast.show({ message: toApiError(error).message, type: 'error' }),
                    })
                  }
                />
              ))}
              {summary.reviewCount > reviews.data.items.length ? (
                <Button
                  title={`See all ${formatNumber(summary.reviewCount)} reviews`}
                  variant="outline"
                  iconRight="chevron-forward"
                  onPress={() => router.push(`/reviews/${product.id}`)}
                />
              ) : null}
            </>
          ) : null}
        </Section>

        {related.data?.length || related.isPending ? (
          <View style={[styles.relatedSection, { backgroundColor: colors.surface }]}>
            <Text variant="h3" style={styles.relatedTitle}>
              Similar products
            </Text>
            <ProductCarousel products={related.data} loading={related.isPending} />
          </View>
        ) : null}
      </ScrollView>

      <View
        style={[
          styles.bar,
          {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            paddingBottom: Math.max(insets.bottom, spacing.md),
            paddingHorizontal: spacing.lg,
          },
        ]}>
        <WishlistButton product={product} variant="outline" size={48} />
        {soldOut ? (
          <Button title="Out of stock" variant="secondary" disabled style={styles.flex} />
        ) : (
          <>
            <Button title="Add to cart" variant="outline" icon="bag-add-outline" onPress={onAddToCart} style={styles.flex} />
            <Button title="Buy now" variant="accent" onPress={onBuyNow} style={styles.flex} />
          </>
        )}
      </View>
    </>
  );
}

function HeaderActions({ onShare }: { onShare: () => void }) {
  const cartCount = useCartStore(selectCartCount);
  return (
    <View style={styles.headerActions}>
      <IconButton name="share-outline" accessibilityLabel="Share product" onPress={onShare} />
      <IconButton
        name="bag-handle-outline"
        accessibilityLabel={cartCount ? `Cart, ${pluralize(cartCount, 'item')}` : 'Cart'}
        badge={cartCount}
        onPress={() => openTab('/cart')}
      />
    </View>
  );
}

export default function ProductDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const product = useProduct(id);
  const addRecent = useRecentlyViewedStore((state) => state.add);
  const productId = product.data?.id;

  useEffect(() => {
    if (productId) addRecent(productId);
  }, [productId, addRecent]);

  if (product.isPending) {
    return (
      <Screen>
        <Stack.Screen options={{ title: '' }} />
        <LoadingSkeleton />
      </Screen>
    );
  }

  if (product.isError) {
    const notFound = toApiError(product.error).status === 404;
    return (
      <Screen>
        <Stack.Screen options={{ title: '' }} />
        {notFound ? (
          <EmptyState
            icon="cube-outline"
            title="Product not available"
            message="This product may have been removed or is no longer sold."
            actionLabel="Continue shopping"
            onAction={() => openTab('/')}
          />
        ) : (
          <ErrorState error={product.error} onRetry={() => product.refetch()} />
        )}
      </Screen>
    );
  }

  return (
    <Screen background="backgroundAlt">
      {/* Keyed so variant selection and quantity reset when navigating between products. */}
      <ProductDetails key={product.data.id} product={product.data} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scroll: {
    gap: 8,
    paddingBottom: 24,
  },
  section: {
    padding: 16,
    gap: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  skeletonBody: {
    padding: 16,
    gap: 12,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  offer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  quantityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  bullet: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  specs: {
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  specRow: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  specLabel: {
    width: 120,
  },
  relatedSection: {
    paddingVertical: 16,
    gap: 12,
  },
  relatedTitle: {
    paddingHorizontal: 16,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
