import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';

import { countActiveFilters, FilterSheet } from '@/components/product/FilterSheet';
import { ProductCard, ProductCardSkeleton } from '@/components/product/ProductCard';
import { SortSheet, sortLabel } from '@/components/product/SortSheet';
import { Chip, EmptyState, ErrorState, Icon, IconButton, Screen, Text } from '@/components/ui';
import { useTheme } from '@/context/ThemeContext';
import { useCategories, useProductFacets, useProductList } from '@/hooks/queries/catalog';
import { useRefresh } from '@/hooks/useRefresh';
import { openTab } from '@/navigation/tabs';
import type { ProductCollection, ProductFilters, ProductSort } from '@/types';
import { formatNumber, formatPrice, pluralize } from '@/utils/format';
import { COLLECTION_TITLES } from '@/utils/links';

const COLLECTIONS: ProductCollection[] = ['trending', 'bestsellers', 'new', 'recommended', 'deals'];
const GAP = 12;
const PADDING = 16;

type Params = {
  q?: string;
  categoryId?: string;
  subcategoryId?: string;
  collection?: string;
  title?: string;
};

function describeFilters(filters: ProductFilters): { key: keyof ProductFilters | 'price'; label: string }[] {
  const chips: { key: keyof ProductFilters | 'price'; label: string }[] = [];
  if (filters.brands?.length) {
    chips.push({ key: 'brands', label: filters.brands.length === 1 ? filters.brands[0] : `${filters.brands.length} brands` });
  }
  if (filters.minPrice != null || filters.maxPrice != null) {
    const label =
      filters.minPrice != null && filters.maxPrice != null
        ? `${formatPrice(filters.minPrice)} – ${formatPrice(filters.maxPrice)}`
        : filters.minPrice != null
          ? `Above ${formatPrice(filters.minPrice)}`
          : `Under ${formatPrice(filters.maxPrice ?? 0)}`;
    chips.push({ key: 'price', label });
  }
  if (filters.minRating) chips.push({ key: 'minRating', label: `${filters.minRating}★ & above` });
  if (filters.minDiscount) chips.push({ key: 'minDiscount', label: `${filters.minDiscount}%+ off` });
  if (filters.inStockOnly) chips.push({ key: 'inStockOnly', label: 'In stock' });
  return chips;
}

export default function ProductListScreen() {
  const params = useLocalSearchParams<Params>();
  const { colors, radius } = useTheme();
  const { width } = useWindowDimensions();
  const q = params.q?.trim() || undefined;
  const collection = COLLECTIONS.find((candidate) => candidate === params.collection);
  const categoryId = params.categoryId || undefined;

  const [subcategoryId, setSubcategoryId] = useState<string | undefined>(params.subcategoryId || undefined);
  const [sort, setSort] = useState<ProductSort>(q ? 'relevance' : 'popularity');
  const [filters, setFilters] = useState<ProductFilters>({});
  const [sheet, setSheet] = useState<'sort' | 'filter' | null>(null);

  const { data: categories } = useCategories();
  const category = categories?.find((candidate) => candidate.id === categoryId);
  const baseQuery = { q, categoryId, subcategoryId, collection };
  const list = useProductList({ ...baseQuery, sort, ...filters });
  const facets = useProductFacets(baseQuery);
  const { refreshing, onRefresh } = useRefresh(() => list.refetch());

  const products = list.data?.pages.flatMap((page) => page.items) ?? [];
  const total = list.data?.pages[0]?.total ?? 0;
  const activeFilters = countActiveFilters(filters);
  const filterChips = describeFilters(filters);

  const title =
    params.title ||
    (q ? `“${q}”` : undefined) ||
    category?.name ||
    (collection ? COLLECTION_TITLES[collection] : undefined) ||
    'All products';

  const columns = width >= 900 ? 4 : width >= 600 ? 3 : 2;
  const cardWidth = Math.floor((width - PADDING * 2 - GAP * (columns - 1)) / columns);

  const removeFilter = (key: keyof ProductFilters | 'price') =>
    setFilters((current) => {
      const next = { ...current };
      if (key === 'price') {
        delete next.minPrice;
        delete next.maxPrice;
      } else {
        delete next[key];
      }
      return next;
    });

  const header = (
    <View style={styles.headerBlock}>
      {category && category.subcategories.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          <Chip label="All" selected={!subcategoryId} onPress={() => setSubcategoryId(undefined)} />
          {category.subcategories.map((subcategory) => (
            <Chip
              key={subcategory.id}
              label={subcategory.name}
              selected={subcategoryId === subcategory.id}
              onPress={() => setSubcategoryId(subcategoryId === subcategory.id ? undefined : subcategory.id)}
            />
          ))}
        </ScrollView>
      ) : null}
      {filterChips.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {filterChips.map((chip) => (
            <Pressable
              key={chip.key}
              onPress={() => removeFilter(chip.key)}
              accessibilityRole="button"
              accessibilityLabel={`Remove filter ${chip.label}`}
              style={[styles.filterChip, { backgroundColor: colors.primarySoft, borderRadius: radius.pill }]}>
              <Text variant="small" color="primary">
                {chip.label}
              </Text>
              <Icon name="close" size={14} color="primary" />
            </Pressable>
          ))}
          <Pressable onPress={() => setFilters({})} hitSlop={6} accessibilityRole="button" style={styles.clearAll}>
            <Text variant="small" color="danger">
              Clear all
            </Text>
          </Pressable>
        </ScrollView>
      ) : null}
      {list.data ? (
        <Text variant="small" color="textSecondary" style={styles.count}>
          {total ? `${pluralize(total, 'product')}${q ? ` for “${q}”` : ''}` : ''}
        </Text>
      ) : null}
    </View>
  );

  return (
    <Screen background="backgroundAlt">
      <Stack.Screen
        options={{
          title,
          headerRight: () => (
            <IconButton
              name="search"
              accessibilityLabel="Search"
              onPress={() => router.push({ pathname: '/search', params: q ? { q } : {} })}
            />
          ),
        }}
      />

      <View style={[styles.toolbar, { backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <Pressable
          onPress={() => setSheet('sort')}
          accessibilityRole="button"
          accessibilityLabel={`Sort by ${sortLabel(sort)}`}
          style={styles.toolButton}>
          <Icon name="swap-vertical" size={18} color="text" />
          <View>
            <Text variant="captionMedium">Sort</Text>
            <Text variant="small" color="textSecondary" numberOfLines={1}>
              {sortLabel(sort)}
            </Text>
          </View>
        </Pressable>
        <View style={[styles.toolDivider, { backgroundColor: colors.border }]} />
        <Pressable
          onPress={() => setSheet('filter')}
          accessibilityRole="button"
          accessibilityLabel={activeFilters ? `Filters, ${activeFilters} applied` : 'Filters'}
          style={styles.toolButton}>
          <Icon name="options-outline" size={18} color="text" />
          <View>
            <Text variant="captionMedium">Filter</Text>
            <Text variant="small" color={activeFilters ? 'primary' : 'textSecondary'}>
              {activeFilters ? `${activeFilters} applied` : 'Brand, price & more'}
            </Text>
          </View>
        </Pressable>
      </View>

      {list.isError && !list.data ? (
        <ErrorState error={list.error} onRetry={() => list.refetch()} />
      ) : list.isPending ? (
        <ScrollView contentContainerStyle={[styles.grid, styles.skeletonGrid]} scrollEnabled={false}>
          {Array.from({ length: columns * 3 }, (_, index) => (
            <ProductCardSkeleton key={index} width={cardWidth} />
          ))}
        </ScrollView>
      ) : (
        <FlatList
          key={columns}
          data={products}
          numColumns={columns}
          keyExtractor={(item) => item.id}
          columnWrapperStyle={{ gap: GAP }}
          contentContainerStyle={styles.grid}
          ListHeaderComponent={header}
          renderItem={({ item }) => <ProductCard product={item} width={cardWidth} />}
          onEndReached={() => {
            if (list.hasNextPage && !list.isFetchingNextPage) list.fetchNextPage();
          }}
          onEndReachedThreshold={0.6}
          initialNumToRender={8}
          windowSize={9}
          removeClippedSubviews
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />
          }
          ListEmptyComponent={
            <EmptyState
              icon="search-outline"
              title="No products found"
              message={
                activeFilters
                  ? 'Try removing some filters to see more results.'
                  : q
                    ? `We couldn't find anything for “${q}”. Check the spelling or try a more general term.`
                    : 'Nothing here yet. Check back soon!'
              }
              actionLabel={activeFilters ? 'Clear filters' : 'Browse categories'}
              onAction={activeFilters ? () => setFilters({}) : () => openTab('/categories')}
              compact
            />
          }
          ListFooterComponent={
            list.isFetchingNextPage ? (
              <ActivityIndicator style={styles.footer} color={colors.primary} />
            ) : products.length > 0 && !list.hasNextPage ? (
              <Text variant="small" color="textMuted" align="center" style={styles.footer}>
                You’ve seen all {formatNumber(total)} products
              </Text>
            ) : undefined
          }
        />
      )}

      <SortSheet visible={sheet === 'sort'} onClose={() => setSheet(null)} value={sort} onChange={setSort} />
      <FilterSheet
        visible={sheet === 'filter'}
        onClose={() => setSheet(null)}
        filters={filters}
        facets={facets.data}
        onApply={setFilters}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  toolButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 10,
  },
  toolDivider: {
    width: StyleSheet.hairlineWidth,
    height: 28,
  },
  grid: {
    padding: PADDING,
    gap: GAP,
  },
  skeletonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  headerBlock: {
    gap: 10,
  },
  chipRow: {
    gap: 8,
    alignItems: 'center',
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  clearAll: {
    paddingHorizontal: 6,
  },
  count: {
    marginTop: 2,
  },
  footer: {
    paddingVertical: 20,
  },
});
