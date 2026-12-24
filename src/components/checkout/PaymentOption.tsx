import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/context/ThemeContext';
import type { IconName } from '@/types';
import { haptics } from '@/utils/haptics';

export function RadioDot({ selected, disabled }: { selected: boolean; disabled?: boolean }) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.radio,
        { borderColor: selected ? colors.primary : colors.borderStrong, opacity: disabled ? 0.5 : 1 },
      ]}>
      {selected ? <View style={[styles.radioDot, { backgroundColor: colors.primary }]} /> : null}
    </View>
  );
}

export interface PaymentOptionProps {
  title: string;
  subtitle?: string;
  icon: IconName;
  selected: boolean;
  onSelect: () => void;
  disabled?: boolean;
  /** Shown on the right of the header, e.g. brand marks. */
  right?: ReactNode;
  /** Expanded content, rendered only while the option is selected. */
  children?: ReactNode;
}

/** Accordion-style payment method: a selectable header that expands to show its form. */
export function PaymentOption({ title, subtitle, icon, selected, onSelect, disabled, right, children }: PaymentOptionProps) {
  const { colors, radius } = useTheme();
  return (
    <View
      style={[
        styles.option,
        {
          borderRadius: radius.lg,
          borderColor: selected ? colors.primary : colors.border,
          backgroundColor: colors.surface,
        },
      ]}>
      <Pressable
        onPress={() => {
          if (selected) return;
          haptics.selection();
          onSelect();
        }}
        disabled={disabled}
        accessibilityRole="radio"
        accessibilityState={{ checked: selected, disabled }}
        accessibilityLabel={subtitle ? `${title}. ${subtitle}` : title}
        style={styles.header}>
        <RadioDot selected={selected} disabled={disabled} />
        <View style={[styles.iconCircle, { backgroundColor: selected ? colors.primarySoft : colors.surfaceMuted }]}>
          <Icon name={icon} size={18} color={disabled ? 'textMuted' : selected ? 'primary' : 'textSecondary'} />
        </View>
        <View style={styles.titles}>
          <Text variant="bodySemibold" color={disabled ? 'textMuted' : 'text'}>
            {title}
          </Text>
          {subtitle ? (
            <Text variant="small" color={disabled ? 'textMuted' : 'textSecondary'}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {right}
      </Pressable>
      {selected && children ? (
        <Animated.View entering={FadeIn.duration(180)} style={[styles.body, { borderTopColor: colors.border }]}>
          {children}
        </Animated.View>
      ) : null}
    </View>
  );
}

export interface ChoiceRowProps {
  selected: boolean;
  onPress: () => void;
  title: string;
  subtitle?: string;
  disabled?: boolean;
  leading?: ReactNode;
  children?: ReactNode;
}

/** Radio row inside an expanded payment option (saved card, saved UPI id, "add new"…). */
export function ChoiceRow({ selected, onPress, title, subtitle, disabled, leading, children }: ChoiceRowProps) {
  const { colors, radius } = useTheme();
  return (
    <View
      style={[
        styles.choice,
        {
          borderRadius: radius.md,
          borderColor: selected ? colors.primary : colors.border,
          backgroundColor: selected ? colors.primarySoft : 'transparent',
        },
      ]}>
      <Pressable
        onPress={() => {
          haptics.selection();
          onPress();
        }}
        disabled={disabled}
        accessibilityRole="radio"
        accessibilityState={{ checked: selected, disabled }}
        accessibilityLabel={subtitle ? `${title}. ${subtitle}` : title}
        style={styles.choiceHeader}>
        <RadioDot selected={selected} disabled={disabled} />
        {leading}
        <View style={styles.titles}>
          <Text variant="bodyMedium" color={disabled ? 'textMuted' : 'text'}>
            {title}
          </Text>
          {subtitle ? (
            <Text variant="small" color={disabled ? 'danger' : 'textSecondary'}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </Pressable>
      {selected && children ? <View style={styles.choiceBody}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  option: {
    borderWidth: 1.5,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titles: {
    flex: 1,
    gap: 1,
  },
  body: {
    borderTopWidth: StyleSheet.hairlineWidth,
    padding: 14,
    gap: 12,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  choice: {
    borderWidth: 1,
  },
  choiceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  choiceBody: {
    paddingHorizontal: 12,
    paddingBottom: 12,
    gap: 10,
  },
});
