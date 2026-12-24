import { createContext, use, useEffect, useRef, type ReactNode } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  View,
  type HostInstance,
  type ScrollViewInstance,
  type ScrollViewProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/context/ThemeContext';
import type { ColorPalette } from '@/theme';

type Edge = 'top' | 'bottom';

export interface ScreenProps {
  children: ReactNode;
  /** Safe-area edges to pad (screens under a native header need none). */
  edges?: Edge[];
  background?: keyof ColorPalette;
  style?: StyleProp<ViewStyle>;
}

/** Full-screen container with the theme background and optional safe-area padding. */
export function Screen({ children, edges = [], background = 'background', style }: ScreenProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.flex,
        {
          backgroundColor: colors[background],
          paddingTop: edges.includes('top') ? insets.top : 0,
          paddingBottom: edges.includes('bottom') ? insets.bottom : 0,
        },
        style,
      ]}>
      {children}
    </View>
  );
}

export interface FormScrollViewProps extends ScrollViewProps {
  children: ReactNode;
  /** Pinned footer (e.g. submit button) that stays above the keyboard. */
  footer?: ReactNode;
  /** Height of a native header above this view, for keyboard offset. */
  headerOffset?: number;
}

/** Space kept between a revealed field and the edge of the visible area. */
const REVEAL_MARGIN = 24;

const RevealContext = createContext<((target: HostInstance | null) => void) | null>(null);

/**
 * For inputs: call the returned function on focus with the field's container to scroll it into
 * view once the keyboard is up. Null outside a FormScrollView.
 */
export function useRevealOnFocus() {
  return use(RevealContext);
}

/** Scrolls `scroll` the least amount that brings `target` fully into the visible area. */
function scrollIntoView(scroll: ScrollViewInstance | null, target: HostInstance | null, scrollY: number, viewportHeight: number) {
  const content = scroll?.getInnerViewRef();
  if (!scroll || !content || !target || viewportHeight <= 0) return;
  target.measureLayout(content, (_x, y, _width, height) => {
    if (y + height + REVEAL_MARGIN > scrollY + viewportHeight) {
      // Below the visible area; a field taller than the viewport is aligned by its top instead.
      const bottomAligned = y + height + REVEAL_MARGIN - viewportHeight;
      scroll.scrollTo({ y: Math.min(bottomAligned, Math.max(0, y - REVEAL_MARGIN)), animated: true });
    } else if (y - REVEAL_MARGIN < scrollY) {
      scroll.scrollTo({ y: Math.max(0, y - REVEAL_MARGIN), animated: true });
    }
  });
}

/**
 * Scrollable form container that keeps the footer above the keyboard and scrolls a focused field
 * (see `useRevealOnFocus`) into view. Uses `padding` on both platforms because Android runs
 * edge-to-edge.
 */
export function FormScrollView({
  children,
  footer,
  headerOffset = 0,
  contentContainerStyle,
  onScroll,
  onLayout,
  scrollEventThrottle = 16,
  ...rest
}: FormScrollViewProps) {
  const insets = useSafeAreaInsets();
  const { colors, spacing } = useTheme();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const scrollY = useRef(0);
  const viewportHeight = useRef(0);
  /** Field focused while the keyboard was hidden: revealed once the keyboard is up. */
  const pending = useRef<HostInstance | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const subscription = Keyboard.addListener('keyboardDidShow', () => {
      const target = pending.current;
      pending.current = null;
      // Lets the keyboard avoiding view finish shrinking the viewport first.
      timer = setTimeout(() => scrollIntoView(scrollRef.current, target, scrollY.current, viewportHeight.current), 100);
    });
    return () => {
      subscription.remove();
      if (timer) clearTimeout(timer);
    };
  }, []);

  const reveal = (target: HostInstance | null) => {
    if (Keyboard.isVisible()) scrollIntoView(scrollRef.current, target, scrollY.current, viewportHeight.current);
    else pending.current = target;
  };

  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={headerOffset} style={styles.flex}>
      <ScrollView
        ref={scrollRef}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={scrollEventThrottle}
        {...rest}
        onScroll={(event) => {
          scrollY.current = event.nativeEvent.contentOffset.y;
          onScroll?.(event);
        }}
        onLayout={(event) => {
          viewportHeight.current = event.nativeEvent.layout.height;
          onLayout?.(event);
        }}
        contentContainerStyle={[{ padding: spacing.xl, paddingBottom: footer ? spacing.xl : insets.bottom + spacing.xl }, contentContainerStyle]}>
        <RevealContext value={reveal}>{children}</RevealContext>
      </ScrollView>
      {footer ? (
        <View
          style={[
            styles.footer,
            {
              backgroundColor: colors.background,
              borderTopColor: colors.border,
              paddingBottom: Math.max(insets.bottom, spacing.md),
              paddingHorizontal: spacing.xl,
            },
          ]}>
          {footer}
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

/** Sticky bottom bar for primary actions (cart total, add to cart…). */
export function StickyFooter({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const insets = useSafeAreaInsets();
  const { colors, spacing, shadows } = useTheme();
  return (
    <View
      style={[
        styles.footer,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          paddingBottom: Math.max(insets.bottom, spacing.md),
          paddingHorizontal: spacing.lg,
          boxShadow: shadows.lg,
        },
        style,
      ]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  footer: {
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
