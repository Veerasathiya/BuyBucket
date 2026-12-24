import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { APP_NAME } from '@/constants/config';
import { useTheme } from '@/context/ThemeContext';
import { brandColors } from '@/theme';

export interface LogoProps {
  /** Height of the mark in points. */
  size?: number;
  showWordmark?: boolean;
  /** Use white artwork on brand-coloured backgrounds. */
  inverse?: boolean;
}

/**
 * BuyBucket mark (bag in a rounded square) with an optional wordmark.
 *
 * The mark keeps the brand colours in both schemes, like the app icon. Its geometry is mirrored
 * by scripts/generate-brand-assets.swift, which renders the icons and native splash image.
 */
export function Logo({ size = 32, showWordmark = true, inverse = false }: LogoProps) {
  const markColor = inverse ? '#FFFFFF' : brandColors.violet;
  const glyphColor = inverse ? brandColors.violet : '#FFFFFF';

  return (
    <View style={styles.row} accessible accessibilityRole="image" accessibilityLabel={APP_NAME}>
      <View
        style={[
          styles.mark,
          { width: size, height: size, borderRadius: size * 0.3, backgroundColor: markColor },
        ]}>
        <Icon name="bag-handle" size={size * 0.6} color={glyphColor} />
        <View
          style={[
            styles.dot,
            {
              width: size * 0.22,
              height: size * 0.22,
              borderRadius: size * 0.11,
              borderWidth: Math.max(1.5, size * 0.05),
              borderColor: markColor,
              backgroundColor: brandColors.orange,
            },
          ]}
        />
      </View>
      {showWordmark ? <Wordmark size={size} inverse={inverse} /> : null}
    </View>
  );
}

/** "BuyBucket" in the logo's type, sized to sit beside a mark of `size` points. */
export function Wordmark({ size = 32, inverse = false }: Pick<LogoProps, 'size' | 'inverse'>) {
  const { colors } = useTheme();
  return (
    <Text style={[styles.wordmark, { fontSize: size * 0.68, lineHeight: size * 0.86, color: inverse ? '#FFFFFF' : colors.text }]}>
      Buy
      <Text style={{ color: inverse ? '#FFFFFF' : colors.primary, fontSize: size * 0.68 }}>Bucket</Text>
    </Text>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  mark: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    position: 'absolute',
    top: -2,
    right: -2,
  },
  wordmark: {
    fontWeight: '800',
    letterSpacing: -0.6,
  },
});
