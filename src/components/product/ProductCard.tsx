import { router } from 'expo-router';
import type { StyleProp, ViewStyle } from 'react-native';
import { StyleSheet, View } from 'react-native';

import { Badge, type BadgeTone } from '@/components/ui/Badge';
import { PressableScale } from '@/components/ui/PressableScale';
import { PriceTag } from '@/components/ui/PriceTag';
import { RatingBadge } from '@/components/ui/Rating';
import { RemoteImage } from '@/components/ui/RemoteImage';
import { Skeleton } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/context/ThemeContext';
import type { ProductBadge, ProductSummary } from '@/types';
import { formatCompactNumber, formatPrice } from '@/utils/format';
import { stockState } from '@/utils/product';

import { WishlistButton } from './WishlistButton';

const BADGES: Record<ProductBadge, { label: string; tone: BadgeTone }> = {
  deal: { label: 'Deal', tone: 'danger' },
  bestseller: { label: 'Bestseller', tone: 'accent' },
  new: { label: 'New', tone: 'info' },
  trending: { label: 'Trending', tone: 'primary' },
};
const BADGE_PRIORITY: ProductBadge[] = ['deal', 'bestseller', 'new', 'trending'];

export interface ProductCardProps {
  product: ProductSummary;
  /** Fixed width for horizontal carousels; grid cells size themselves with `style`. */
  width?: number;
  style?: StyleProp<ViewStyle>;
}

/** Product tile used by grids and carousels. */
export function ProductCard({ product, width, style }: ProductCardProps) {
  const { colors, radius } = useTheme();
  const stock = stockState(product.stock);
  const badge = BADGE_PRIORITY.find((candidate) => product.badges.includes(candidate));
  const soldOut = stock === 'out_of_stock';

  return (
    <PressableScale
      onPress={() => router.push(`/product/${product.id}`)}
      accessibilityRole="button"
      accessibilityLabel={`${product.brand} ${product.title}, ${formatPrice(product.price)}${soldOut ? ', out of stock' : ''}`}
      style={[
        styles.card,
        { width, backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.lg },
        style,
      ]}>
      <View style={[styles.imageWrap, { backgroundColor: colors.imageWell, borderRadius: radius.md }]}>
        <RemoteImage
          uri={product.thumbnail}
          style={[styles.image, soldOut && styles.dimmed]}
          recyclingKey={product.id}
          accessibilityLabel={product.title}
        />
        {badge ? (
          <Badge label={BADGES[badge].label} tone={BADGES[badge].tone} variant="solid" style={styles.badge} />
        ) : null}
        <WishlistButton product={product} size={32} style={styles.wishlist} />
        {soldOut ? (
          <View style={[styles.soldOut, { backgroundColor: colors.overlay }]}>
            <Text variant="small" style={styles.soldOutText}>
              Out of stock
            </Text>
          </View>
        ) : null}
      </View>
      <View style={styles.body}>
        <Text variant="small" color="textSecondary" numberOfLines={1}>
          {product.brand}
        </Text>
        <Text variant="caption" numberOfLines={2} style={styles.title}>
          {product.title}
        </Text>
        <View style={styles.ratingRow}>
          <RatingBadge value={product.rating} />
          <Text variant="small" color="textMuted">
            ({formatCompactNumber(product.ratingCount)})
          </Text>
        </View>
        <PriceTag price={product.price} mrp={product.mrp} size="sm" />
        {stock === 'low_stock' ? (
          <Text variant="small" color="warning">
            Only {product.stock} left
          </Text>
        ) : null}
      </View>
    </PressableScale>
  );
}

export function ProductCardSkeleton({ width, style }: { width?: number; style?: StyleProp<ViewStyle> }) {
  const { colors, radius } = useTheme();
  return (
    <View
      style={[styles.card, { width, backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.lg }, style]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <View style={styles.imageWrap}>
        <Skeleton height="100%" radius={radius.md} />
      </View>
      <View style={styles.body}>
        <Skeleton width="40%" height={10} />
        <Skeleton width="92%" height={12} />
        <Skeleton width="70%" height={12} />
        <Skeleton width="35%" height={16} radius={4} />
        <Skeleton width="55%" height={16} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 8,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  imageWrap: {
    aspectRatio: 1,
    overflow: 'hidden',
  },
  image: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    bottom: 10,
  },
  dimmed: {
    opacity: 0.45,
  },
  badge: {
    position: 'absolute',
    top: 8,
    left: 8,
  },
  wishlist: {
    position: 'absolute',
    top: 6,
    right: 6,
  },
  soldOut: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingVertical: 5,
    alignItems: 'center',
  },
  soldOutText: {
    color: '#FFFFFF',
  },
  body: {
    paddingTop: 8,
    paddingHorizontal: 2,
    gap: 4,
  },
  title: {
    minHeight: 36,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
});
