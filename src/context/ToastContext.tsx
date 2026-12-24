import { createContext, use, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/context/ThemeContext';
import { useKeyboardHeight } from '@/hooks/useKeyboardHeight';
import type { IconName, ToastType } from '@/types';
import { haptics } from '@/utils/haptics';

export interface ToastOptions {
  message: string;
  type?: ToastType;
  /** e.g. { label: 'Undo', onPress } */
  action?: { label: string; onPress: () => void };
  durationMs?: number;
}

interface ToastState extends Required<Pick<ToastOptions, 'message' | 'type'>> {
  id: number;
  action?: ToastOptions['action'];
}

interface ToastApi {
  show: (options: ToastOptions) => void;
  hide: () => void;
}

const ToastContext = createContext<ToastApi | null>(null);

/** Imperative access for code outside components (e.g. mutation callbacks). */
let globalApi: ToastApi | null = null;
export const toast = {
  show: (options: ToastOptions) => globalApi?.show(options),
  success: (message: string) => globalApi?.show({ message, type: 'success' }),
  error: (message: string) => globalApi?.show({ message, type: 'error' }),
  info: (message: string) => globalApi?.show({ message, type: 'info' }),
};

const ICONS: Record<ToastType, IconName> = {
  success: 'checkmark-circle',
  error: 'alert-circle',
  info: 'information-circle',
};

export function ToastProvider({ children }: PropsWithChildren) {
  const [current, setCurrent] = useState<ToastState | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const counter = useRef(0);
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();
  const { colors, isDark, radius, shadows } = useTheme();

  const hide = () => {
    if (timer.current) clearTimeout(timer.current);
    setCurrent(null);
  };

  const show = ({ message, type = 'info', action, durationMs }: ToastOptions) => {
    if (timer.current) clearTimeout(timer.current);
    counter.current += 1;
    setCurrent({ id: counter.current, message, type, action });
    if (type === 'error') haptics.error();
    timer.current = setTimeout(() => setCurrent(null), durationMs ?? (action ? 4500 : 2800));
  };

  const api: ToastApi = { show, hide };
  useEffect(() => {
    globalApi = api;
    return () => {
      globalApi = null;
    };
  });

  const accent = current ? { success: colors.success, error: colors.danger, info: colors.info }[current.type] : colors.info;

  return (
    <ToastContext value={api}>
      {children}
      {/* Above the tab bar, or above the keyboard while it is open. */}
      <View pointerEvents="box-none" style={[styles.host, { bottom: keyboardHeight > 0 ? keyboardHeight + 12 : insets.bottom + 84 }]}>
        {current ? (
          <Animated.View
            key={current.id}
            entering={FadeInDown.springify().damping(18)}
            exiting={FadeOutDown.duration(180)}
            layout={LinearTransition}
            accessibilityLiveRegion="polite"
            accessibilityRole="alert"
            style={[
              styles.toast,
              {
                backgroundColor: isDark ? colors.surfaceElevated : '#1C1D26',
                borderRadius: radius.md,
                boxShadow: shadows.lg,
                borderColor: isDark ? colors.border : 'transparent',
              },
            ]}>
            <Icon name={ICONS[current.type]} size={20} color={accent} />
            <Text variant="captionMedium" style={styles.message} numberOfLines={3}>
              {current.message}
            </Text>
            {current.action ? (
              <Pressable
                onPress={() => {
                  current.action?.onPress();
                  hide();
                }}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={current.action.label}>
                <Text variant="captionMedium" style={{ color: isDark ? colors.primary : '#B4A8FF' }}>
                  {current.action.label.toUpperCase()}
                </Text>
              </Pressable>
            ) : null}
          </Animated.View>
        ) : null}
      </View>
    </ToastContext>
  );
}

export function useToast(): ToastApi {
  const api = use(ToastContext);
  if (!api) throw new Error('useToast must be used inside ToastProvider');
  return api;
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    width: '100%',
    maxWidth: 560,
    borderWidth: 1,
  },
  message: {
    flex: 1,
    color: '#FFFFFF',
  },
});
