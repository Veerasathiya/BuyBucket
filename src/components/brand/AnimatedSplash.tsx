import { SplashScreen } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Text } from '@/components/ui/Text';
import { BRAND_SPLASH_COLOR } from '@/constants/config';

import { Logo, Wordmark } from './Logo';

/**
 * Size of the mark in the native splash image: app.json shows it at `imageWidth` 70, which is
 * this mark plus the accent dot's 2pt overflow on each side.
 */
const MARK_SIZE = 66;
const INTRO_MS = 900;

/**
 * Continues the native splash without a visible handoff: its first frame is the same mark at the
 * same size and position. The mark then pops and the wordmark and tagline rise in below it; the
 * overlay fades out once the app is ready. Rendered above the navigator on cold start only.
 */
export function AnimatedSplash({ ready, onFinish }: { ready: boolean; onFinish: () => void }) {
  const reduceMotion = useReducedMotion();
  const [introDone, setIntroDone] = useState(false);
  const markScale = useSharedValue(1);
  const captionProgress = useSharedValue(reduceMotion ? 1 : 0);
  const overlayOpacity = useSharedValue(1);

  const startIntro = () => {
    // The overlay is on screen now, so the native splash can go without a flash.
    SplashScreen.hide();
    if (reduceMotion) {
      setIntroDone(true);
      return;
    }
    markScale.set(
      withSequence(
        withTiming(1.08, { duration: 180, easing: Easing.out(Easing.quad) }),
        withSpring(1, { damping: 10, stiffness: 160 })
      )
    );
    captionProgress.set(withDelay(160, withTiming(1, { duration: 380, easing: Easing.out(Easing.cubic) })));
  };

  useEffect(() => {
    const timer = setTimeout(() => setIntroDone(true), reduceMotion ? 0 : INTRO_MS);
    return () => clearTimeout(timer);
  }, [reduceMotion]);

  useEffect(() => {
    if (!ready || !introDone) return;
    overlayOpacity.set(
      withTiming(0, { duration: 320, easing: Easing.out(Easing.quad) }, (finished) => {
        if (finished) scheduleOnRN(onFinish);
      })
    );
  }, [ready, introDone, overlayOpacity, onFinish]);

  const overlayStyle = useAnimatedStyle(() => ({ opacity: overlayOpacity.get() }));
  const markStyle = useAnimatedStyle(() => ({ transform: [{ scale: markScale.get() }] }));
  const captionStyle = useAnimatedStyle(() => ({
    opacity: captionProgress.get(),
    transform: [{ translateY: (1 - captionProgress.get()) * 10 }],
  }));

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, styles.container, overlayStyle]}
      onLayout={startIntro}
      pointerEvents={ready && introDone ? 'none' : 'auto'}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      {/* Light content on the brand colour; the app's own style returns when the splash unmounts. */}
      <StatusBar style="light" />
      <Animated.View style={markStyle}>
        <Logo size={MARK_SIZE} showWordmark={false} inverse />
      </Animated.View>
      {/* Laid out below the centred mark, so the mark stays where the native splash drew it. */}
      <Animated.View style={[styles.caption, captionStyle]}>
        <Wordmark size={44} inverse />
        <Text variant="caption" style={styles.tagline}>
          Everything you love, delivered.
        </Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: BRAND_SPLASH_COLOR,
    zIndex: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  caption: {
    position: 'absolute',
    top: '50%',
    left: 0,
    right: 0,
    marginTop: MARK_SIZE / 2 + 20,
    alignItems: 'center',
    gap: 8,
  },
  tagline: {
    color: 'rgba(255, 255, 255, 0.85)',
    letterSpacing: 0.3,
  },
});
