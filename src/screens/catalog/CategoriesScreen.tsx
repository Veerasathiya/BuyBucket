import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { Button, ErrorState, Icon, RemoteImage, Screen, Skeleton, Text } from '@/components/ui';
import { useTheme } from '@/context/ThemeContext';
import { useCategories } from '@/hooks/queries/catalog';
import { mixColors } from '@/utils/color';
import { pluralize } from '@/utils/format';
import { productListHref } from '@/utils/links';

const SIDEBAR_WIDTH = 96;

export default function CategoriesScreen() {
  const { colors, radius, isDark } = useTheme();
  const { width } = useWindowDimensions();
  const { data: categories, isPending, isError, error, refetch } = useCategories();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (isError && !categories) {
    return (
      <Screen>
        <ErrorState error={error} onRetry={() => refetch()} />
      </Screen>
    );
  }

  const selected = categories?.find((category) => category.id === selectedId) ?? categories?.[0];
  const panelWidth = width - SIDEBAR_WIDTH;
  const columns = panelWidth >= 520 ? 4 : 3;
  const tileWidth = Math.floor((panelWidth - 32 - 12 * (columns - 1)) / columns);

  return (
    <Screen>
      <Pressable
        onPress={() => router.push('/search')}
        accessibilityRole="search"
        accessibilityLabel="Search products"
        style={[styles.search, { backgroundColor: colors.inputBackground, borderColor: colors.border, borderRadius: radius.md }]}>
        <Icon name="search" size={18} color="textMuted" />
        <Text variant="body" color="textMuted">
          Search in all categories
        </Text>
      </Pressable>

      <View style={styles.body}>
        <ScrollView
          style={[styles.sidebar, { backgroundColor: colors.backgroundAlt }]}
          showsVerticalScrollIndicator={false}
          accessibilityRole="tablist">
          {isPending
            ? Array.from({ length: 8 }, (_, index) => (
                <View key={index} style={styles.sideItem}>
                  <Skeleton width={40} height={40} radius={20} />
                  <Skeleton width={56} height={10} />
                </View>
              ))
            : categories?.map((category) => {
                const active = category.id === selected?.id;
                return (
                  <Pressable
                    key={category.id}
                    onPress={() => setSelectedId(category.id)}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={category.name}
                    style={[styles.sideItem, active && { backgroundColor: colors.background }]}>
                    {active ? <View style={[styles.activeBar, { backgroundColor: colors.primary }]} /> : null}
                    <View style={[styles.sideIcon, { backgroundColor: `${category.color}${isDark ? '33' : '1A'}` }]}>
                      <Icon name={category.icon} size={20} color={category.color} />
                    </View>
                    <Text
                      variant="small"
                      align="center"
                      color={active ? 'text' : 'textSecondary'}
                      weight={active ? '700' : '500'}
                      numberOfLines={2}>
                      {category.name}
                    </Text>
                  </Pressable>
                );
              })}
        </ScrollView>

        <ScrollView style={styles.panel} contentContainerStyle={styles.panelContent} showsVerticalScrollIndicator={false}>
          {selected ? (
            <>
              <Pressable
                onPress={() => router.push(productListHref({ categoryId: selected.id }))}
                accessibilityRole="button"
                accessibilityLabel={`Shop all ${selected.name}`}
                style={[
                  styles.hero,
                  {
                    borderRadius: radius.lg,
                    backgroundColor: selected.color,
                    // Deepened under the copy so white text stays legible on light category colours.
                    backgroundImage: `linear-gradient(135deg, ${mixColors(selected.color, '#000000', 0.4)} 0%, ${mixColors(selected.color, '#000000', 0.3)} 60%, ${selected.color} 100%)`,
                  },
                ]}>
                <View style={styles.heroCopy}>
                  <Text variant="h3" style={styles.white}>
                    {selected.name}
                  </Text>
                  <Text variant="small" style={styles.whiteMuted} numberOfLines={2}>
                    {selected.description}
                  </Text>
                  <Text variant="captionMedium" style={styles.white}>
                    Shop all {selected.productCount} →
                  </Text>
                </View>
                <RemoteImage uri={selected.image} style={styles.heroImage} />
              </Pressable>

              <Text variant="title">Shop by type</Text>
              <View style={styles.grid}>
                {selected.subcategories.map((subcategory) => (
                  <Pressable
                    key={subcategory.id}
                    onPress={() =>
                      router.push(
                        productListHref({ categoryId: selected.id, subcategoryId: subcategory.id, title: subcategory.name })
                      )
                    }
                    accessibilityRole="button"
                    accessibilityLabel={`${subcategory.name}, ${pluralize(subcategory.productCount, 'product')}`}
                    style={({ pressed }) => [styles.tile, { width: tileWidth, opacity: pressed ? 0.7 : 1 }]}>
                    <View style={[styles.tileImage, { width: tileWidth, height: tileWidth, backgroundColor: colors.imageWell, borderRadius: radius.lg }]}>
                      <RemoteImage uri={subcategory.image} style={styles.fill} recyclingKey={subcategory.id} />
                    </View>
                    <Text variant="small" align="center" numberOfLines={2}>
                      {subcategory.name}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <Button
                title={`Explore all ${selected.name}`}
                variant="outline"
                iconRight="arrow-forward"
                onPress={() => router.push(productListHref({ categoryId: selected.id }))}
              />
            </>
          ) : (
            <View style={styles.panelContent}>
              <Skeleton height={120} radius={16} />
              <Skeleton width={120} height={16} />
            </View>
          )}
        </ScrollView>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 44,
    marginHorizontal: 16,
    marginBottom: 10,
    paddingHorizontal: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  body: {
    flex: 1,
    flexDirection: 'row',
  },
  sidebar: {
    width: SIDEBAR_WIDTH,
    flexGrow: 0,
  },
  sideItem: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: 14,
    paddingHorizontal: 6,
  },
  activeBar: {
    position: 'absolute',
    left: 0,
    top: 12,
    bottom: 12,
    width: 3,
    borderTopRightRadius: 3,
    borderBottomRightRadius: 3,
  },
  sideIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  panel: {
    flex: 1,
  },
  panelContent: {
    padding: 16,
    gap: 16,
  },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 120,
    overflow: 'hidden',
  },
  heroCopy: {
    flex: 1,
    padding: 14,
    gap: 4,
  },
  heroImage: {
    width: 96,
    height: 96,
    marginRight: 8,
  },
  white: {
    color: '#FFFFFF',
  },
  whiteMuted: {
    color: 'rgba(255, 255, 255, 0.88)',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  tile: {
    gap: 6,
    alignItems: 'center',
  },
  tileImage: {
    padding: 10,
  },
  fill: {
    flex: 1,
  },
});
