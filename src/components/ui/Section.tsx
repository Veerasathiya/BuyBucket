import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/context/ThemeContext';

import { Text } from './Text';

export interface SectionProps {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
  children: ReactNode;
  /** Render without the card surface (content sits on the screen background). */
  plain?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Titled block used to group content on detail screens (checkout, order details…). */
export function Section({ title, subtitle, actionLabel, onAction, children, plain = false, style }: SectionProps) {
  const { colors, radius, spacing } = useTheme();
  return (
    <View
      style={[
        styles.section,
        !plain && {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderRadius: radius.lg,
          borderWidth: StyleSheet.hairlineWidth,
          padding: spacing.lg,
        },
        style,
      ]}>
      <View style={styles.header}>
        <View style={styles.titles}>
          <Text variant="h3" accessibilityRole="header">
            {title}
          </Text>
          {subtitle ? (
            <Text variant="caption" color="textSecondary">
              {subtitle}
            </Text>
          ) : null}
        </View>
        {actionLabel && onAction ? (
          <Pressable onPress={onAction} hitSlop={10} accessibilityRole="button" accessibilityLabel={`${actionLabel}: ${title}`}>
            <Text variant="captionMedium" color="primary">
              {actionLabel}
            </Text>
          </Pressable>
        ) : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  titles: {
    flex: 1,
    gap: 2,
  },
});
