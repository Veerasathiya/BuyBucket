import { StyleSheet, Text as RNText, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { useTheme } from '@/context/ThemeContext';
import type { CardBrand } from '@/types';

const BRAND_STYLE: Record<Exclude<CardBrand, 'unknown' | 'mastercard'>, { background: string; label: string }> = {
  visa: { background: '#1A1F71', label: 'VISA' },
  rupay: { background: '#0B6B3A', label: 'RuPay' },
  amex: { background: '#2E77BC', label: 'AMEX' },
};

/** Small card-network mark drawn with views (no image assets needed). */
export function CardBrandMark({ brand }: { brand: CardBrand }) {
  const { colors } = useTheme();

  if (brand === 'unknown') {
    return (
      <View style={[styles.mark, { backgroundColor: colors.surfaceMuted }]}>
        <Icon name="card-outline" size={16} color="textSecondary" />
      </View>
    );
  }
  if (brand === 'mastercard') {
    return (
      <View style={[styles.mark, { backgroundColor: '#1F1F1F' }]} accessibilityLabel="Mastercard">
        <View style={[styles.circle, { backgroundColor: '#EB001B', marginRight: -6 }]} />
        <View style={[styles.circle, { backgroundColor: '#F79E1B', opacity: 0.9 }]} />
      </View>
    );
  }
  const { background, label } = BRAND_STYLE[brand];
  return (
    <View style={[styles.mark, { backgroundColor: background }]} accessibilityLabel={label}>
      <RNText style={styles.label} allowFontScaling={false}>
        {label}
      </RNText>
    </View>
  );
}

const styles = StyleSheet.create({
  mark: {
    width: 42,
    height: 28,
    borderRadius: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circle: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  label: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
    fontStyle: 'italic',
    letterSpacing: 0.4,
  },
});
