import { View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';

import { useTheme } from '@/context/ThemeContext';
import { makeStyles } from '@/theme';

import { PressableScale } from './PressableScale';

export interface CardProps extends ViewProps {
  padding?: number;
  /** Elevated cards get a soft shadow in light mode. */
  elevated?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

/** Rounded surface used for grouped content. */
export function Card({ padding, elevated = false, onPress, style, children, accessibilityLabel, ...rest }: CardProps) {
  const styles = useStyles();
  const { spacing, shadows } = useTheme();
  const cardStyle = [
    styles.card,
    { padding: padding ?? spacing.lg },
    elevated ? { boxShadow: shadows.md } : null,
    style,
  ];
  if (onPress) {
    return (
      <PressableScale onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel} style={cardStyle} scaleTo={0.985}>
        {children}
      </PressableScale>
    );
  }
  return (
    <View {...rest} style={cardStyle}>
      {children}
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
}));
