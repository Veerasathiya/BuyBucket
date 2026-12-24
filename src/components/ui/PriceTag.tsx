import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { formatPrice } from '@/utils/format';
import { discountPercent } from '@/utils/pricing';

import { Text } from './Text';

export interface PriceTagProps {
  price: number;
  mrp?: number;
  size?: 'sm' | 'md' | 'lg';
  /** Show "(x% off)" after the MRP. */
  showDiscount?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** "₹1,499  ₹2,999  50% off" */
export function PriceTag({ price, mrp, size = 'md', showDiscount = true, style }: PriceTagProps) {
  const off = mrp ? discountPercent(price, mrp) : 0;
  const priceVariant = size === 'lg' ? 'priceLarge' : size === 'md' ? 'price' : 'bodySemibold';
  const minorVariant = size === 'lg' ? 'body' : 'caption';
  return (
    <View
      style={[styles.row, style]}
      accessible
      accessibilityLabel={`Price ${formatPrice(price)}${off > 0 && mrp ? `, was ${formatPrice(mrp)}, ${off}% off` : ''}`}>
      <Text variant={priceVariant} color="price">
        {formatPrice(price)}
      </Text>
      {off > 0 && mrp ? (
        <>
          <Text variant={minorVariant} color="textMuted" strike>
            {formatPrice(mrp)}
          </Text>
          {showDiscount ? (
            <Text variant={size === 'lg' ? 'bodySemibold' : 'captionMedium'} color="discount">
              {off}% off
            </Text>
          ) : null}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    columnGap: 6,
  },
});
