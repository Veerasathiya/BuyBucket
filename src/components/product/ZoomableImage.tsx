import { useState } from 'react';
import { StyleSheet } from 'react-native';
import {
  GestureDetector,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { RemoteImage } from '@/components/ui/RemoteImage';

const MAX_SCALE = 4;
const DOUBLE_TAP_SCALE = 2.5;

function clamp(value: number, min: number, max: number) {
  'worklet';
  return Math.min(Math.max(value, min), max);
}

export interface ZoomableImageProps {
  uri: string;
  width: number;
  height: number;
  accessibilityLabel?: string;
  /** Called when the image enters or leaves the zoomed state (e.g. to lock paging). */
  onZoomChange?: (zoomed: boolean) => void;
}

/** Image with pinch-to-zoom, pan while zoomed, and double-tap to zoom in/out. */
export function ZoomableImage({ uri, width, height, accessibilityLabel, onZoomChange }: ZoomableImageProps) {
  const [zoomed, setZoomed] = useState(false);
  const scale = useSharedValue(1);
  const startScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const zoomedOnUi = useSharedValue(false);

  const reportZoom = (value: boolean) => {
    setZoomed(value);
    onZoomChange?.(value);
  };

  const updateZoomState = (value: boolean) => {
    'worklet';
    if (zoomedOnUi.get() === value) return;
    zoomedOnUi.set(value);
    scheduleOnRN(reportZoom, value);
  };

  /** Keeps the scaled image inside the viewport. */
  const clampTranslation = (nextScale: number, x: number, y: number) => {
    'worklet';
    const maxX = (width * (nextScale - 1)) / 2;
    const maxY = (height * (nextScale - 1)) / 2;
    return { x: clamp(x, -maxX, maxX), y: clamp(y, -maxY, maxY) };
  };

  const reset = () => {
    'worklet';
    scale.set(withTiming(1));
    translateX.set(withTiming(0));
    translateY.set(withTiming(0));
    updateZoomState(false);
  };

  const pinch = usePinchGesture({
    onActivate: () => {
      'worklet';
      startScale.set(scale.get());
    },
    onUpdate: (event) => {
      'worklet';
      const next = clamp(startScale.get() * event.scale, 0.8, MAX_SCALE + 0.5);
      scale.set(next);
      const bounded = clampTranslation(Math.max(next, 1), translateX.get(), translateY.get());
      translateX.set(bounded.x);
      translateY.set(bounded.y);
    },
    onDeactivate: () => {
      'worklet';
      if (scale.get() <= 1.05) {
        reset();
        return;
      }
      const next = Math.min(scale.get(), MAX_SCALE);
      scale.set(withTiming(next));
      updateZoomState(true);
    },
  });

  const pan = usePanGesture({
    enabled: zoomed,
    averageTouches: true,
    onActivate: () => {
      'worklet';
      startX.set(translateX.get());
      startY.set(translateY.get());
    },
    onUpdate: (event) => {
      'worklet';
      const bounded = clampTranslation(scale.get(), startX.get() + event.translationX, startY.get() + event.translationY);
      translateX.set(bounded.x);
      translateY.set(bounded.y);
    },
  });

  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    onActivate: (event) => {
      'worklet';
      if (scale.get() > 1.05) {
        reset();
        return;
      }
      const target = clampTranslation(
        DOUBLE_TAP_SCALE,
        (width / 2 - event.x) * (DOUBLE_TAP_SCALE - 1),
        (height / 2 - event.y) * (DOUBLE_TAP_SCALE - 1)
      );
      scale.set(withTiming(DOUBLE_TAP_SCALE));
      translateX.set(withTiming(target.x));
      translateY.set(withTiming(target.y));
      updateZoomState(true);
    },
  });

  const gesture = useSimultaneousGestures(pinch, pan, doubleTap);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.get() }, { translateY: translateY.get() }, { scale: scale.get() }],
  }));

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View
        style={[styles.container, { width, height }, animatedStyle]}
        accessible
        accessibilityRole="image"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint="Pinch or double tap to zoom">
        <RemoteImage uri={uri} style={styles.image} priority="high" recyclingKey={uri} />
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'visible',
  },
  image: {
    flex: 1,
  },
});
