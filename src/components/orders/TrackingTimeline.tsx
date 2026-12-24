import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/context/ThemeContext';
import type { TrackingEvent } from '@/types';
import { formatDate, formatDateTime } from '@/utils/format';

const DOT = 22;

/** Soft expanding ring around the step that is currently in progress. */
function PulseRing({ color }: { color: string }) {
  const progress = useSharedValue(0);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (reduceMotion) return;
    progress.set(withRepeat(withTiming(1, { duration: 1600, easing: Easing.out(Easing.quad) }), -1, false));
  }, [progress, reduceMotion]);

  const style = useAnimatedStyle(() => ({
    opacity: 0.45 * (1 - progress.get()),
    transform: [{ scale: 1 + progress.get() * 0.9 }],
  }));

  if (reduceMotion) return null;
  return <Animated.View pointerEvents="none" style={[styles.pulse, { backgroundColor: color }, style]} />;
}

export interface TrackingTimelineProps {
  events: TrackingEvent[];
  /** Hides descriptions and locations except for the latest completed step. */
  compact?: boolean;
}

/**
 * Vertical order timeline: completed steps are filled and described, upcoming steps show only
 * their expected date (their descriptions are written for when they have happened).
 */
export function TrackingTimeline({ events, compact = false }: TrackingTimelineProps) {
  const { colors } = useTheme();
  const lastDoneIndex = events.reduce((last, event, index) => (event.timestamp ? index : last), -1);
  const finished = events.every((event) => event.timestamp !== null);

  return (
    <View accessibilityRole="list">
      {events.map((event, index) => {
        const done = event.timestamp !== null;
        const isLast = index === events.length - 1;
        const nextDone = !isLast && events[index + 1].timestamp !== null;
        const negative = event.status === 'cancelled' || event.status === 'payment_failed';
        const current = index === lastDoneIndex;
        const tint = negative ? colors.danger : done ? colors.success : colors.borderStrong;
        const showDetails = done && (!compact || current);
        const when = event.timestamp
          ? formatDateTime(event.timestamp)
          : event.expectedAt
            ? `Expected by ${formatDate(event.expectedAt, 'short')}`
            : 'Pending';

        return (
          <View
            key={`${event.status}-${index}`}
            style={styles.row}
            accessible
            accessibilityLabel={`${event.title}. ${done ? 'Completed' : 'Upcoming'}. ${when}. ${showDetails ? event.description : ''}`}>
            <View style={styles.rail}>
              <View style={styles.dotWrap}>
                {current && !finished && !negative ? <PulseRing color={tint} /> : null}
                <View style={[styles.dot, { backgroundColor: done ? tint : colors.surface, borderColor: tint }]}>
                  {done ? <Icon name={negative ? 'close' : 'checkmark'} size={13} color="onStatus" /> : null}
                </View>
              </View>
              {!isLast ? (
                <View style={[styles.line, { backgroundColor: nextDone ? colors.success : colors.border }]} />
              ) : null}
            </View>
            <View style={[styles.body, !isLast && styles.bodySpacing]}>
              <Text variant={current ? 'bodySemibold' : 'bodyMedium'} color={done ? (negative ? 'danger' : 'text') : 'textMuted'}>
                {event.title}
              </Text>
              {showDetails ? (
                <Text variant="caption" color="textSecondary">
                  {event.description}
                </Text>
              ) : null}
              {showDetails && event.location ? (
                <View style={styles.location}>
                  <Icon name="location-outline" size={12} color="textMuted" />
                  <Text variant="small" color="textMuted">
                    {event.location}
                  </Text>
                </View>
              ) : null}
              <Text variant="small" color="textMuted">
                {when}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  rail: {
    width: DOT,
    alignItems: 'center',
  },
  dotWrap: {
    width: DOT,
    height: DOT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulse: {
    position: 'absolute',
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
  },
  line: {
    flex: 1,
    width: 2,
    marginVertical: 2,
    borderRadius: 1,
  },
  body: {
    flex: 1,
    gap: 2,
    paddingTop: 1,
  },
  bodySpacing: {
    paddingBottom: 20,
  },
  location: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
});
