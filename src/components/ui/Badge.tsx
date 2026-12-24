import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/context/ThemeContext';
import type { IconName } from '@/types';

import { Icon } from './Icon';
import { Text } from './Text';

export type BadgeTone = 'primary' | 'accent' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';

export interface BadgeProps {
  label: string;
  tone?: BadgeTone;
  variant?: 'soft' | 'solid';
  icon?: IconName;
  size?: 'sm' | 'md';
  style?: StyleProp<ViewStyle>;
}

export function Badge({ label, tone = 'primary', variant = 'soft', icon, size = 'sm', style }: BadgeProps) {
  const { colors } = useTheme();
  // `onSolid` is the label colour on the solid fill; `text` the label colour on the soft one.
  const tones: Record<BadgeTone, { solid: string; onSolid: string; soft: string; text: string }> = {
    primary: { solid: colors.primary, onSolid: colors.onPrimary, soft: colors.primarySoft, text: colors.primary },
    accent: { solid: colors.accent, onSolid: colors.onAccent, soft: colors.accentSoft, text: colors.accentText },
    success: { solid: colors.success, onSolid: colors.onStatus, soft: colors.successSoft, text: colors.success },
    warning: { solid: colors.warning, onSolid: colors.onStatus, soft: colors.warningSoft, text: colors.warning },
    danger: { solid: colors.danger, onSolid: colors.onStatus, soft: colors.dangerSoft, text: colors.danger },
    info: { solid: colors.info, onSolid: colors.onStatus, soft: colors.infoSoft, text: colors.info },
    neutral: { solid: colors.textSecondary, onSolid: colors.textInverse, soft: colors.surfaceMuted, text: colors.textSecondary },
  };
  const palette = tones[tone];
  const foreground = variant === 'solid' ? palette.onSolid : palette.text;

  return (
    <View
      style={[
        styles.badge,
        size === 'md' && styles.medium,
        { backgroundColor: variant === 'solid' ? palette.solid : palette.soft },
        style,
      ]}>
      {icon ? <Icon name={icon} size={size === 'md' ? 14 : 11} color={foreground} /> : null}
      <Text variant={size === 'md' ? 'small' : 'tiny'} style={{ color: foreground }} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
  },
  medium: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    gap: 5,
  },
});
