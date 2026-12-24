import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Badge } from '@/components/ui/Badge';
import { Icon } from '@/components/ui/Icon';
import { RatingBadge } from '@/components/ui/Rating';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/context/ThemeContext';
import type { Review } from '@/types';
import { formatDate } from '@/utils/format';

export interface ReviewCardProps {
  review: Review;
  onHelpful?: (reviewId: string) => void;
  /** Long comments are clamped until expanded. */
  clampLines?: number;
}

export function ReviewCard({ review, onHelpful, clampLines = 4 }: ReviewCardProps) {
  const { colors, radius } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const [marked, setMarked] = useState(false);
  const [truncated, setTruncated] = useState(false);

  const markHelpful = () => {
    if (marked) return;
    setMarked(true);
    onHelpful?.(review.id);
  };

  return (
    <View style={[styles.card, { borderColor: colors.border, borderRadius: radius.lg }]}>
      <View style={styles.header}>
        <RatingBadge value={review.rating} />
        <Text variant="bodySemibold" numberOfLines={2} style={styles.title}>
          {review.title}
        </Text>
      </View>
      <Text
        variant="caption"
        color="textSecondary"
        numberOfLines={expanded ? undefined : clampLines}
        onTextLayout={(event) => {
          if (!expanded && event.nativeEvent.lines.length >= clampLines) setTruncated(true);
        }}>
        {review.comment}
      </Text>
      {truncated ? (
        <Pressable onPress={() => setExpanded((value) => !value)} hitSlop={8} accessibilityRole="button">
          <Text variant="captionMedium" color="primary">
            {expanded ? 'Show less' : 'Read more'}
          </Text>
        </Pressable>
      ) : null}
      <View style={styles.footer}>
        <View style={styles.author}>
          <Text variant="small" color="textSecondary" numberOfLines={1}>
            {review.userName} · {formatDate(review.createdAt, 'medium')}
          </Text>
          {review.verifiedPurchase ? <Badge label="Verified purchase" tone="success" icon="checkmark-circle" /> : null}
        </View>
        {onHelpful ? (
          <Pressable
            onPress={markHelpful}
            disabled={marked}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={marked ? 'Marked as helpful' : `Mark review as helpful, ${review.helpfulCount} people found it helpful`}
            style={[styles.helpful, { borderColor: marked ? colors.primary : colors.border, borderRadius: radius.pill }]}>
            <Icon name={marked ? 'thumbs-up' : 'thumbs-up-outline'} size={14} color={marked ? 'primary' : 'textSecondary'} />
            <Text variant="small" color={marked ? 'primary' : 'textSecondary'}>
              {review.helpfulCount + (marked ? 1 : 0)}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
    gap: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  title: {
    flex: 1,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 2,
  },
  author: {
    flex: 1,
    gap: 6,
    alignItems: 'flex-start',
  },
  helpful: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
});
