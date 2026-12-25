import { router } from 'expo-router';
import { FlatList, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';

import { Button, EmptyState, Icon, PriceTag, RatingBadge, RemoteImage, Screen, Text } from '@/components/ui';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import { useCartActions } from '@/hooks/useCartActions';
import { openTab } from '@/navigation/tabs';
import { addToWishlist, removeFromWishlist, useAppDispatch, useAppSelector } from '@/store';
import type { WishlistItem } from '@/types';
import { pluralize } from '@/utils/format';
import { haptics } from '@/utils/haptics';
import { stockState } from '@/utils/product';

const GAP = 12;
const PADDING = 16;

function WishlistCard({ item, width }: { item: WishlistItem; width: number }) {
  const { colors, radius } = useTheme();
  const toast = useToast();
  const dispatch = useAppDispatch();
  const { moveToCart } = useCartActions();
  const soldOut = stockState(item.stock) === 'out_of_stock';

  const onRemove = () => {
    const removed = dispatch(removeFromWishlist(item.productId));
    if (!removed) return;
    haptics.selection();
    toast.show({ message: 'Removed from wishlist', type: 'info', action: { label: 'Undo', onPress: () => dispatch(addToWishlist(removed)) } });
  };

  return (
    <View style={[styles.card, { width, backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.lg }]}>
      <Pressable
        onPress={() => router.push(`/product/${item.productId}`)}
        accessibilityRole="button"
        accessibilityLabel={`${item.brand} ${item.title}`}>
        <View style={[styles.imageWrap, { backgroundColor: colors.imageWell, borderRadius: radius.md }]}>
          <RemoteImage uri={item.image} style={[styles.image, soldOut && styles.dimmed]} recyclingKey={item.productId} />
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
            {item.brand}
          </Text>
          <Text variant="caption" numberOfLines={2} style={styles.title}>
            {item.title}
          </Text>
          <RatingBadge value={item.rating} count={item.ratingCount} />
          <PriceTag price={item.price} mrp={item.mrp} size="sm" />
        </View>
      </Pressable>
      <Pressable
        onPress={onRemove}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={`Remove ${item.title} from wishlist`}
        style={[styles.remove, { backgroundColor: colors.surface }]}>
        <Icon name="close" size={16} color="textSecondary" />
      </Pressable>
      <Button
        title={soldOut ? 'Out of stock' : item.hasVariants ? 'Select options' : 'Move to cart'}
        variant={soldOut ? 'secondary' : 'outline'}
        size="sm"
        icon={soldOut ? undefined : item.hasVariants ? 'options-outline' : 'bag-add-outline'}
        disabled={soldOut}
        onPress={() => moveToCart(item)}
        fullWidth
      />
    </View>
  );
}

export default function WishlistScreen() {
  const { width } = useWindowDimensions();
  const items = useAppSelector((state) => state.wishlist.items);
  const columns = width >= 900 ? 4 : width >= 600 ? 3 : 2;
  const cardWidth = Math.floor((width - PADDING * 2 - GAP * (columns - 1)) / columns);

  if (items.length === 0) {
    return (
      <Screen>
        <EmptyState
          icon="heart-outline"
          title="Your wishlist is empty"
          message="Tap the heart on any product to save it here for later."
          actionLabel="Explore products"
          onAction={() => openTab('/')}
        />
      </Screen>
    );
  }

  return (
    <Screen background="backgroundAlt">
      <FlatList
        key={columns}
        data={items}
        numColumns={columns}
        keyExtractor={(item) => item.productId}
        columnWrapperStyle={{ gap: GAP }}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <Text variant="caption" color="textSecondary">
            {pluralize(items.length, 'item')} saved
          </Text>
        }
        renderItem={({ item }) => <WishlistCard item={item} width={cardWidth} />}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: PADDING,
    gap: GAP,
  },
  card: {
    padding: 8,
    gap: 10,
    borderWidth: StyleSheet.hairlineWidth,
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
  remove: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 1px 4px rgba(0, 0, 0, 0.12)',
  },
});
