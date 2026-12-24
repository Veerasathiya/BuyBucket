import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { Icon } from '@/components/ui/Icon';
import { useTheme } from '@/context/ThemeContext';
import type { IconName } from '@/types';

const SIZE = 104;
const PARTICLES = 14;
const PARTICLE_COLORS = ['#5B3DF5', '#FF7A1A', '#16A34A', '#F5B700', '#EC4899', '#0EA5E9'];

function Particle({ index, progress }: { index: number; progress: SharedValue<number> }) {
  const angle = (index / PARTICLES) * Math.PI * 2 + (index % 2 ? 0.2 : -0.1);
  const distance = 78 + (index % 3) * 16;
  const size = 6 + (index % 3) * 2;
  const style = useAnimatedStyle(() => {
    const p = progress.get();
    return {
      opacity: p < 0.15 ? p / 0.15 : 1 - (p - 0.15) / 0.85,
      transform: [
        { translateX: Math.cos(angle) * distance * p },
        { translateY: Math.sin(angle) * distance * p },
        { scale: 1 - p * 0.4 },
      ],
    };
  });
  return (
    <Animated.View
      style={[
        styles.particle,
        { width: size, height: size, borderRadius: index % 4 === 0 ? 2 : size / 2, backgroundColor: PARTICLE_COLORS[index % PARTICLE_COLORS.length] },
        style,
      ]}
    />
  );
}

/** Animated status badge: pops in, then (for success) bursts a ring of confetti dots. */
export function SuccessBurst({ tone = 'success', icon = 'checkmark' }: { tone?: 'success' | 'danger'; icon?: IconName }) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(reduceMotion ? 1 : 0.4);
  const burst = useSharedValue(0);
  const shake = useSharedValue(0);
  const color = tone === 'success' ? colors.success : colors.danger;
  const soft = tone === 'success' ? colors.successSoft : colors.dangerSoft;

  useEffect(() => {
    if (reduceMotion) return;
    scale.set(withSpring(1, { damping: 9, stiffness: 160 }));
    if (tone === 'success') {
      burst.set(withDelay(180, withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) })));
    } else {
      shake.set(
        withDelay(
          200,
          withSequence(
            withTiming(-8, { duration: 60 }),
            withTiming(8, { duration: 80 }),
            withTiming(-6, { duration: 70 }),
            withTiming(6, { duration: 70 }),
            withTiming(0, { duration: 60 })
          )
        )
      );
    }
  }, [burst, reduceMotion, scale, shake, tone]);

  const badgeStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }, { translateX: shake.get() }],
  }));

  return (
    <View style={styles.container} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {tone === 'success' && !reduceMotion
        ? Array.from({ length: PARTICLES }, (_, index) => <Particle key={index} index={index} progress={burst} />)
        : null}
      <Animated.View style={[styles.halo, { backgroundColor: soft }, badgeStyle]}>
        <View style={[styles.badge, { backgroundColor: color }]}>
          <Icon name={icon} size={48} color="onStatus" />
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: SIZE + 80,
    height: SIZE + 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  halo: {
    width: SIZE + 28,
    height: SIZE + 28,
    borderRadius: (SIZE + 28) / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  particle: {
    position: 'absolute',
  },
});
