import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/context/ThemeContext';
import type { IconName } from '@/types';
import { formatCompactNumber } from '@/utils/format';
import { haptics } from '@/utils/haptics';

import { Icon } from './Icon';
import { Text } from './Text';

/** Green/amber/red pill such as "4.3 ★". */
export function RatingBadge({ value, count, size = 'sm' }: { value: number; count?: number; size?: 'sm' | 'md' }) {
  const { colors } = useTheme();
  const background = value >= 3.5 ? colors.ratingBadge : value >= 2.5 ? colors.warning : colors.danger;
  return (
    <View style={styles.badgeRow} accessible accessibilityLabel={`Rated ${value.toFixed(1)} out of 5${count ? `, ${count} ratings` : ''}`}>
      <View style={[styles.badge, size === 'md' && styles.badgeMedium, { backgroundColor: background }]}>
        <Text variant={size === 'md' ? 'captionMedium' : 'small'} color="onStatus">
          {value.toFixed(1)}
        </Text>
        <Icon name="star" size={size === 'md' ? 12 : 10} color="onStatus" />
      </View>
      {count !== undefined ? (
        <Text variant="small" color="textMuted">
          ({formatCompactNumber(count)})
        </Text>
      ) : null}
    </View>
  );
}

/** Read-only stars with half-star precision. */
export function RatingStars({ value, size = 14 }: { value: number; size?: number }) {
  const stars: IconName[] = [1, 2, 3, 4, 5].map((star) =>
    value >= star - 0.25 ? 'star' : value >= star - 0.75 ? 'star-half' : 'star-outline'
  );
  return (
    <View style={styles.stars} accessible accessibilityLabel={`${value.toFixed(1)} out of 5 stars`}>
      {stars.map((name, index) => (
        <Icon key={index} name={name} size={size} color="star" />
      ))}
    </View>
  );
}

const LABELS = ['', 'Terrible', 'Bad', 'Okay', 'Good', 'Excellent'];

/** Interactive 1-5 star picker used when writing a review. */
export function StarRatingInput({ value, onChange, size = 38 }: { value: number; onChange: (value: number) => void; size?: number }) {
  return (
    <View style={styles.inputWrap}>
      <View style={styles.stars} accessibilityRole="adjustable" accessibilityLabel={`Rating: ${value || 'none'} of 5`}>
        {[1, 2, 3, 4, 5].map((star) => (
          <Pressable
            key={star}
            onPress={() => {
              haptics.selection();
              onChange(star);
            }}
            hitSlop={4}
            accessibilityRole="button"
            accessibilityLabel={`${star} star${star > 1 ? 's' : ''}, ${LABELS[star]}`}
            style={styles.starButton}>
            <Icon name={star <= value ? 'star' : 'star-outline'} size={size} color={star <= value ? 'star' : 'borderStrong'} />
          </Pressable>
        ))}
      </View>
      <Text variant="captionMedium" color={value ? 'text' : 'textMuted'}>
        {value ? LABELS[value] : 'Tap a star to rate'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 5,
  },
  badgeMedium: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 3,
  },
  stars: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  inputWrap: {
    alignItems: 'center',
    gap: 8,
  },
  starButton: {
    paddingHorizontal: 4,
  },
});
