import type { StyleProp, ViewStyle } from 'react-native';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { Icon } from '@/components/ui/Icon';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import { openTab } from '@/navigation/tabs';
import { addToWishlist, removeFromWishlist, selectIsWishlisted, toWishlistItem, useAppDispatch, useAppSelector } from '@/store';
import type { ProductSummary } from '@/types';
import { haptics } from '@/utils/haptics';

export interface WishlistButtonProps {
  product: ProductSummary;
  size?: number;
  /** `overlay` floats on product images; `outline` sits next to buttons. */
  variant?: 'overlay' | 'outline';
  style?: StyleProp<ViewStyle>;
}

/** Heart toggle that adds/removes a product from the persisted wishlist. */
export function WishlistButton({ product, size = 34, variant = 'overlay', style }: WishlistButtonProps) {
  const { colors } = useTheme();
  const toast = useToast();
  const wishlisted = useAppSelector(selectIsWishlisted(product.id));
  const dispatch = useAppDispatch();
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  const onPress = () => {
    scale.set(withSequence(withTiming(1.3, { duration: 110 }), withSpring(1, { damping: 8, stiffness: 260 })));
    if (!wishlisted) {
      dispatch(addToWishlist(toWishlistItem(product)));
      haptics.light();
      toast.show({
        message: 'Saved to wishlist',
        type: 'success',
        action: { label: 'View', onPress: () => openTab('/wishlist') },
      });
      return;
    }
    const removed = dispatch(removeFromWishlist(product.id));
    haptics.selection();
    toast.show({
      message: 'Removed from wishlist',
      type: 'info',
      action: removed ? { label: 'Undo', onPress: () => dispatch(addToWishlist(removed)) } : undefined,
    });
  };

  const overlay = variant === 'overlay';
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={wishlisted ? `Remove ${product.title} from wishlist` : `Add ${product.title} to wishlist`}
      accessibilityState={{ selected: wishlisted }}
      style={[
        styles.button,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: overlay ? colors.surface : 'transparent',
          borderColor: colors.border,
          borderWidth: overlay ? 0 : 1,
          boxShadow: overlay ? '0 1px 4px rgba(0, 0, 0, 0.12)' : undefined,
        },
        style,
      ]}>
      <Animated.View style={animatedStyle}>
        <Icon
          name={wishlisted ? 'heart' : 'heart-outline'}
          size={Math.round(size * 0.55)}
          color={wishlisted ? 'danger' : 'textSecondary'}
        />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
