import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Skeleton } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/context/ThemeContext';
import { openTab } from '@/navigation/tabs';
import type { Category } from '@/types';
import { productListHref } from '@/utils/links';

const SKELETONS = [0, 1, 2, 3, 4, 5];

/** Horizontal row of category shortcuts with tinted icon circles. */
export function CategoryRail({ categories, loading }: { categories: Category[] | undefined; loading?: boolean }) {
  const { colors, isDark } = useTheme();

  if (loading && !categories?.length) {
    return (
      <View style={[styles.content, styles.row]}>
        {SKELETONS.map((item) => (
          <View key={item} style={styles.item}>
            <Skeleton width={60} height={60} radius={30} />
            <Skeleton width={52} height={10} />
          </View>
        ))}
      </View>
    );
  }

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.content}>
      {(categories ?? []).map((category) => (
        <Pressable
          key={category.id}
          onPress={() => router.push(productListHref({ categoryId: category.id }))}
          accessibilityRole="button"
          accessibilityLabel={`${category.name}, ${category.productCount} products`}
          style={({ pressed }) => [styles.item, pressed && styles.pressed]}>
          <View style={[styles.circle, { backgroundColor: `${category.color}${isDark ? '33' : '1A'}` }]}>
            <Icon name={category.icon} size={26} color={category.color} />
          </View>
          <Text variant="small" align="center" numberOfLines={2} style={styles.label}>
            {category.name}
          </Text>
        </Pressable>
      ))}
      <Pressable
        onPress={() => openTab('/categories')}
        accessibilityRole="button"
        accessibilityLabel="All categories"
        style={({ pressed }) => [styles.item, pressed && styles.pressed]}>
        <View style={[styles.circle, { backgroundColor: colors.surfaceMuted }]}>
          <Icon name="apps" size={24} color="textSecondary" />
        </View>
        <Text variant="small" align="center" style={styles.label}>
          All
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 16,
    gap: 12,
  },
  row: {
    flexDirection: 'row',
  },
  item: {
    width: 68,
    alignItems: 'center',
    gap: 6,
  },
  pressed: {
    opacity: 0.7,
  },
  circle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    lineHeight: 15,
  },
});
