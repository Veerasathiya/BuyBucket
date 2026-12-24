import { StyleSheet, View } from 'react-native';

import { RatingStars } from '@/components/ui/Rating';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/context/ThemeContext';
import type { ReviewSummary, StarRating } from '@/types';
import { formatNumber, pluralize } from '@/utils/format';

const STARS: StarRating[] = [5, 4, 3, 2, 1];

/** Average rating with a per-star distribution. */
export function RatingSummary({ summary }: { summary: ReviewSummary }) {
  const { colors } = useTheme();
  const max = Math.max(1, ...STARS.map((star) => summary.breakdown[star]));
  const barColor = (star: StarRating) =>
    star >= 4 ? colors.ratingBadge : star === 3 ? colors.warning : colors.danger;

  return (
    <View style={styles.container}>
      <View style={styles.average}>
        <Text variant="display">{summary.average.toFixed(1)}</Text>
        <RatingStars value={summary.average} size={14} />
        <Text variant="small" color="textSecondary" align="center">
          {pluralize(summary.ratingCount, 'rating')}
          {'\n'}
          {pluralize(summary.reviewCount, 'review')}
        </Text>
      </View>
      <View style={styles.bars}>
        {STARS.map((star) => {
          const count = summary.breakdown[star];
          return (
            <View
              key={star}
              style={styles.barRow}
              accessible
              accessibilityLabel={`${star} star: ${formatNumber(count)} ratings`}>
              <Text variant="small" color="textSecondary" style={styles.starLabel}>
                {star}★
              </Text>
              <View style={[styles.track, { backgroundColor: colors.surfaceMuted }]}>
                <View style={[styles.fill, { width: `${(count / max) * 100}%`, backgroundColor: barColor(star) }]} />
              </View>
              <Text variant="small" color="textMuted" style={styles.count}>
                {formatNumber(count)}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
  },
  average: {
    alignItems: 'center',
    gap: 4,
    minWidth: 96,
  },
  bars: {
    flex: 1,
    gap: 6,
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  starLabel: {
    width: 24,
  },
  track: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 3,
  },
  count: {
    minWidth: 40,
    textAlign: 'right',
  },
});
