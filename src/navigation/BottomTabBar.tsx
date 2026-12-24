import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/context/ThemeContext';
import { selectCartCount, useCartStore } from '@/store/cartStore';
import { useWishlistStore } from '@/store/wishlistStore';
import type { IconName } from '@/types';
import { pluralize } from '@/utils/format';
import { haptics } from '@/utils/haptics';

interface TabConfig {
  label: string;
  icon: IconName;
  activeIcon: IconName;
}

const TABS: Record<string, TabConfig> = {
  index: { label: 'Home', icon: 'home-outline', activeIcon: 'home' },
  categories: { label: 'Categories', icon: 'grid-outline', activeIcon: 'grid' },
  wishlist: { label: 'Wishlist', icon: 'heart-outline', activeIcon: 'heart' },
  cart: { label: 'Cart', icon: 'bag-handle-outline', activeIcon: 'bag-handle' },
  profile: { label: 'Profile', icon: 'person-outline', activeIcon: 'person' },
};

const BAR_HEIGHT = 60;
const PILL_WIDTH = 56;

/** Bottom navigation with an animated active pill, filled active icons and live badges. */
export function BottomTabBar({ state, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const { colors, shadows } = useTheme();
  const [width, setWidth] = useState(0);
  const cartCount = useCartStore(selectCartCount);
  const wishlistCount = useWishlistStore((store) => store.items.length);

  const tabWidth = width / Math.max(1, state.routes.length);
  const pillStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: withSpring(state.index * tabWidth + (tabWidth - PILL_WIDTH) / 2, { damping: 20, stiffness: 220 }) }],
  }));

  const badges: Record<string, number> = { cart: cartCount, wishlist: wishlistCount };

  return (
    <View
      style={[
        styles.bar,
        {
          paddingBottom: insets.bottom,
          height: BAR_HEIGHT + insets.bottom,
          backgroundColor: colors.tabBar,
          borderTopColor: colors.border,
          boxShadow: shadows.md,
        },
      ]}>
      <View style={styles.row} onLayout={(event) => setWidth(event.nativeEvent.layout.width)} accessibilityRole="tablist">
        {width > 0 ? (
          <Animated.View style={[styles.pill, { backgroundColor: colors.primarySoft }, pillStyle]} />
        ) : null}
        {state.routes.map((route, index) => {
          const config = TABS[route.name] ?? { label: route.name, icon: 'ellipse-outline', activeIcon: 'ellipse' };
          const focused = state.index === index;
          const badge = badges[route.name] ?? 0;

          const onPress = () => {
            const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) {
              haptics.selection();
              navigateToTab(route.key);
            }
          };

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={badge > 0 ? `${config.label}, ${pluralize(badge, 'item')}` : config.label}
              style={styles.tab}>
              <View style={styles.iconWrap}>
                <Icon name={focused ? config.activeIcon : config.icon} size={23} color={focused ? 'primary' : 'textSecondary'} />
                {badge > 0 ? (
                  <View style={[styles.badge, { backgroundColor: colors.accent, borderColor: colors.tabBar }]}>
                    <Text variant="tiny" color="onAccent" style={styles.badgeText}>
                      {badge > 99 ? '99+' : badge}
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text variant="small" color={focused ? 'primary' : 'textSecondary'} style={focused && styles.activeLabel} numberOfLines={1}>
                {config.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  row: {
    flex: 1,
    flexDirection: 'row',
  },
  pill: {
    position: 'absolute',
    top: 7,
    left: 0,
    width: PILL_WIDTH,
    height: 30,
    borderRadius: 15,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingTop: 2,
  },
  iconWrap: {
    height: 30,
    width: PILL_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: 0,
    right: 8,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    letterSpacing: 0,
    fontSize: 9,
  },
  activeLabel: {
    fontWeight: '700',
  },
});
