import { ActivityIndicator, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { useTheme } from '@/context/ThemeContext';
import { toApiError } from '@/services/api/errors';
import { makeStyles } from '@/theme';
import type { IconName } from '@/types';

import { Button } from './Button';
import { Icon } from './Icon';
import { Text } from './Text';

export interface EmptyStateProps {
  icon: IconName;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Friendly placeholder for empty lists and screens. */
export function EmptyState({
  icon,
  title,
  message,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondary,
  compact = false,
  style,
}: EmptyStateProps) {
  const styles = useStyles();
  return (
    <Animated.View entering={FadeIn.duration(250)} style={[styles.container, compact && styles.compact, style]}>
      <View style={[styles.iconCircle, compact && styles.iconCircleCompact]}>
        <View style={styles.iconInner}>
          <Icon name={icon} size={compact ? 30 : 40} color="primary" />
        </View>
      </View>
      <Text variant={compact ? 'h3' : 'h2'} align="center">
        {title}
      </Text>
      {message ? (
        <Text variant="body" color="textSecondary" align="center" style={styles.message}>
          {message}
        </Text>
      ) : null}
      {actionLabel && onAction ? <Button title={actionLabel} onPress={onAction} style={styles.action} /> : null}
      {secondaryLabel && onSecondary ? <Button title={secondaryLabel} onPress={onSecondary} variant="ghost" /> : null}
    </Animated.View>
  );
}

export interface ErrorStateProps {
  error: unknown;
  onRetry?: () => void;
  title?: string;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Error placeholder with retry; shows an offline variant for network errors. */
export function ErrorState({ error, onRetry, title, compact, style }: ErrorStateProps) {
  const apiError = toApiError(error);
  const offline = apiError.isNetworkError;
  return (
    <EmptyState
      icon={offline ? 'cloud-offline-outline' : 'alert-circle-outline'}
      title={title ?? (offline ? 'You are offline' : 'Something went wrong')}
      message={apiError.message}
      actionLabel={onRetry ? 'Try again' : undefined}
      onAction={onRetry}
      compact={compact}
      style={style}
    />
  );
}

export function LoadingState({ label, style }: { label?: string; style?: StyleProp<ViewStyle> }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={[styles.container, style]} accessibilityRole="progressbar" accessibilityLabel={label ?? 'Loading'}>
      <ActivityIndicator size="large" color={colors.primary} />
      {label ? (
        <Text variant="caption" color="textSecondary">
          {label}
        </Text>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.md,
    paddingHorizontal: theme.spacing.xxxl,
    paddingVertical: theme.spacing.huge,
  },
  compact: {
    flex: 0,
    paddingVertical: theme.spacing.xxl,
  },
  iconCircle: {
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: theme.colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.sm,
  },
  iconCircleCompact: {
    width: 84,
    height: 84,
    borderRadius: 42,
  },
  iconInner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  message: {
    maxWidth: 320,
  },
  action: {
    marginTop: theme.spacing.md,
    minWidth: 180,
  },
}));
