import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { Chip } from '@/components/ui/Chip';
import { Divider } from '@/components/ui/Divider';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import type { ProductFacets, ProductFilters } from '@/types';
import { formatPrice } from '@/utils/format';

const PRICE_BUCKETS: { label: string; min?: number; max?: number }[] = [
  { label: `Under ${formatPrice(500)}`, max: 500 },
  { label: `${formatPrice(500)} – ${formatPrice(1000)}`, min: 500, max: 1000 },
  { label: `${formatPrice(1000)} – ${formatPrice(5000)}`, min: 1000, max: 5000 },
  { label: `${formatPrice(5000)} – ${formatPrice(20000)}`, min: 5000, max: 20000 },
  { label: `Above ${formatPrice(20000)}`, min: 20000 },
];
const RATINGS = [4, 3];
const DISCOUNTS = [10, 25, 40, 60];
const BRAND_PREVIEW = 8;

interface Draft {
  brands: string[];
  minPrice: string;
  maxPrice: string;
  minRating?: number;
  minDiscount?: number;
  inStockOnly: boolean;
}

function toDraft(filters: ProductFilters): Draft {
  return {
    brands: filters.brands ?? [],
    minPrice: filters.minPrice != null ? String(filters.minPrice) : '',
    maxPrice: filters.maxPrice != null ? String(filters.maxPrice) : '',
    minRating: filters.minRating,
    minDiscount: filters.minDiscount,
    inStockOnly: Boolean(filters.inStockOnly),
  };
}

function parsePrice(text: string): number | undefined {
  const value = Number.parseInt(text.replace(/\D/g, ''), 10);
  return Number.isFinite(value) ? value : undefined;
}

function fromDraft(draft: Draft): ProductFilters {
  return {
    brands: draft.brands.length ? draft.brands : undefined,
    minPrice: parsePrice(draft.minPrice),
    maxPrice: parsePrice(draft.maxPrice),
    minRating: draft.minRating,
    minDiscount: draft.minDiscount,
    inStockOnly: draft.inStockOnly || undefined,
  };
}

/** Number of filter groups in use, for the badge on the Filter button. */
export function countActiveFilters(filters: ProductFilters): number {
  return [
    filters.brands?.length,
    filters.minPrice != null || filters.maxPrice != null,
    filters.minRating,
    filters.minDiscount,
    filters.inStockOnly,
  ].filter(Boolean).length;
}

export interface FilterSheetProps {
  visible: boolean;
  onClose: () => void;
  filters: ProductFilters;
  facets: ProductFacets | undefined;
  onApply: (filters: ProductFilters) => void;
}

export function FilterSheet({ visible, onClose, filters, facets, onApply }: FilterSheetProps) {
  const [draft, setDraft] = useState<Draft>(() => toDraft(filters));
  const [brandQuery, setBrandQuery] = useState('');
  const [showAllBrands, setShowAllBrands] = useState(false);
  const [wasVisible, setWasVisible] = useState(visible);

  // Start from the applied filters every time the sheet opens.
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setDraft(toDraft(filters));
      setBrandQuery('');
      setShowAllBrands(false);
    }
  }

  const update = (patch: Partial<Draft>) => setDraft((current) => ({ ...current, ...patch }));

  const brands = facets?.brands ?? [];
  const query = brandQuery.trim().toLowerCase();
  const matchingBrands = query ? brands.filter((brand) => brand.name.toLowerCase().includes(query)) : brands;
  // Keep selected brands visible even when the list is collapsed.
  const visibleBrands =
    showAllBrands || query
      ? matchingBrands
      : matchingBrands.filter((brand, index) => index < BRAND_PREVIEW || draft.brands.includes(brand.name));

  const priceRange = facets?.priceRange;
  const buckets = priceRange
    ? PRICE_BUCKETS.filter((bucket) => (bucket.min ?? 0) <= priceRange.max && (bucket.max ?? Infinity) >= priceRange.min)
    : PRICE_BUCKETS;

  const min = parsePrice(draft.minPrice);
  const max = parsePrice(draft.maxPrice);
  const priceError = min != null && max != null && min > max ? 'Minimum price must be lower than maximum' : undefined;

  const toggleBrand = (name: string) =>
    update({
      brands: draft.brands.includes(name) ? draft.brands.filter((brand) => brand !== name) : [...draft.brands, name],
    });

  const apply = () => {
    if (priceError) return;
    onApply(fromDraft(draft));
    onClose();
  };

  const clear = () => setDraft(toDraft({}));

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Filters"
      maxHeightRatio={0.9}
      footer={
        <>
          <Button title="Clear all" variant="outline" onPress={clear} style={styles.footerButton} />
          <Button title="Apply" onPress={apply} disabled={Boolean(priceError)} style={styles.footerButton} />
        </>
      }>
      {brands.length > 0 ? (
        <View style={styles.section}>
          <Text variant="title">Brand</Text>
          {brands.length > BRAND_PREVIEW ? (
            <TextField
              value={brandQuery}
              onChangeText={setBrandQuery}
              placeholder="Search brands"
              leftIcon="search"
              autoCorrect={false}
              returnKeyType="search"
            />
          ) : null}
          {visibleBrands.map((brand) => (
            <Checkbox
              key={brand.name}
              checked={draft.brands.includes(brand.name)}
              onChange={() => toggleBrand(brand.name)}
              label={
                <Text variant="body">
                  {brand.name}{' '}
                  <Text variant="caption" color="textMuted">
                    ({brand.count})
                  </Text>
                </Text>
              }
              accessibilityLabel={`${brand.name}, ${brand.count} products`}
            />
          ))}
          {query && matchingBrands.length === 0 ? (
            <Text variant="caption" color="textSecondary">
              No brands match “{brandQuery.trim()}”
            </Text>
          ) : null}
          {!query && brands.length > BRAND_PREVIEW ? (
            <Button
              title={showAllBrands ? 'Show fewer brands' : `Show all ${brands.length} brands`}
              variant="ghost"
              size="sm"
              onPress={() => setShowAllBrands((value) => !value)}
              style={styles.leftButton}
            />
          ) : null}
        </View>
      ) : null}

      <Divider spacing={4} />
      <View style={styles.section}>
        <Text variant="title">Price</Text>
        <View style={styles.chips}>
          {buckets.map((bucket) => {
            const selected = min === bucket.min && max === bucket.max;
            return (
              <Chip
                key={bucket.label}
                label={bucket.label}
                selected={selected}
                onPress={() =>
                  update(
                    selected
                      ? { minPrice: '', maxPrice: '' }
                      : {
                          minPrice: bucket.min != null ? String(bucket.min) : '',
                          maxPrice: bucket.max != null ? String(bucket.max) : '',
                        }
                  )
                }
              />
            );
          })}
        </View>
        <View style={styles.priceRow}>
          <TextField
            label="Min (₹)"
            value={draft.minPrice}
            onChangeText={(text) => update({ minPrice: text.replace(/\D/g, '') })}
            keyboardType="number-pad"
            placeholder={priceRange ? String(priceRange.min) : '0'}
            containerStyle={styles.priceField}
            maxLength={7}
          />
          <TextField
            label="Max (₹)"
            value={draft.maxPrice}
            onChangeText={(text) => update({ maxPrice: text.replace(/\D/g, '') })}
            keyboardType="number-pad"
            placeholder={priceRange ? String(priceRange.max) : 'Any'}
            containerStyle={styles.priceField}
            maxLength={7}
          />
        </View>
        {priceError ? (
          <Text variant="small" color="danger">
            {priceError}
          </Text>
        ) : null}
      </View>

      <Divider spacing={4} />
      <View style={styles.section}>
        <Text variant="title">Customer rating</Text>
        <View style={styles.chips}>
          {RATINGS.map((rating) => (
            <Chip
              key={rating}
              label={`${rating}★ & above`}
              selected={draft.minRating === rating}
              onPress={() => update({ minRating: draft.minRating === rating ? undefined : rating })}
            />
          ))}
        </View>
      </View>

      <Divider spacing={4} />
      <View style={styles.section}>
        <Text variant="title">Discount</Text>
        <View style={styles.chips}>
          {DISCOUNTS.map((discount) => (
            <Chip
              key={discount}
              label={`${discount}% or more`}
              selected={draft.minDiscount === discount}
              onPress={() => update({ minDiscount: draft.minDiscount === discount ? undefined : discount })}
            />
          ))}
        </View>
      </View>

      <Divider spacing={4} />
      <View style={styles.section}>
        <Text variant="title">Availability</Text>
        <Checkbox
          checked={draft.inStockOnly}
          onChange={(checked) => update({ inStockOnly: checked })}
          label="Hide out-of-stock items"
        />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 12,
    paddingVertical: 14,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  priceRow: {
    flexDirection: 'row',
    gap: 12,
  },
  priceField: {
    flex: 1,
  },
  leftButton: {
    alignSelf: 'flex-start',
  },
  footerButton: {
    flex: 1,
  },
});
