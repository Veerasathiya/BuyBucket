import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { ENV, MOCK_HINTS } from '@/constants/config';
import { useTheme } from '@/context/ThemeContext';
import type { IconName, SocialProvider } from '@/types';
import { PASSWORD_RULES, passwordStrength } from '@/utils/validation';

/** Title block used at the top of every auth screen. */
export function AuthHeader({ icon, title, subtitle }: { icon?: IconName; title: string; subtitle?: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={styles.header}>
      {icon ? (
        <View style={[styles.headerIcon, { backgroundColor: colors.primarySoft }]}>
          <Icon name={icon} size={28} color="primary" />
        </View>
      ) : null}
      <Text variant="h1" accessibilityRole="header">
        {title}
      </Text>
      {subtitle ? (
        <Text variant="body" color="textSecondary">
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}

/** Inline error banner for failed submissions. */
export function FormError({ message, action }: { message?: string; action?: { label: string; onPress: () => void } }) {
  const { colors, radius } = useTheme();
  if (!message) return null;
  return (
    <Animated.View
      entering={FadeIn.duration(160)}
      accessibilityLiveRegion="assertive"
      accessibilityRole="alert"
      style={[styles.error, { backgroundColor: colors.dangerSoft, borderRadius: radius.md }]}>
      <Icon name="alert-circle" size={18} color="danger" />
      <View style={styles.errorBody}>
        <Text variant="caption" color="danger">
          {message}
        </Text>
        {action ? (
          <Pressable onPress={action.onPress} hitSlop={8} accessibilityRole="button">
            <Text variant="captionMedium" color="danger" style={styles.underline}>
              {action.label}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </Animated.View>
  );
}

/** Shows the mock backend's demo credentials (only when the mock API is enabled). */
export function DemoHint({ children, onUse, useLabel }: { children: ReactNode; onUse?: () => void; useLabel?: string }) {
  const { colors, radius } = useTheme();
  if (!ENV.useMockApi) return null;
  return (
    <View style={[styles.demo, { backgroundColor: colors.infoSoft, borderRadius: radius.md }]}>
      <Icon name="flask-outline" size={18} color="info" />
      <View style={styles.demoBody}>
        <Text variant="caption" color="text">
          {children}
        </Text>
        {onUse ? (
          <Pressable onPress={onUse} hitSlop={8} accessibilityRole="button">
            <Text variant="captionMedium" color="info">
              {useLabel ?? 'Use demo account'}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

export const DEMO_LOGIN_TEXT = `Demo mode — log in with ${MOCK_HINTS.email} or ${MOCK_HINTS.phone}, password ${MOCK_HINTS.password}.`;

/** Strength bar and rule checklist under a new-password field. */
export function PasswordStrength({ password }: { password: string }) {
  const { colors } = useTheme();
  const score = passwordStrength(password);
  const labels = ['', 'Weak', 'Fair', 'Good', 'Strong'];
  const palette = ['', colors.danger, colors.warning, colors.info, colors.success];
  if (!password) return null;

  return (
    <View style={styles.strength} accessible accessibilityLabel={`Password strength: ${labels[score]}`}>
      <View style={styles.bars}>
        {[1, 2, 3, 4].map((step) => (
          <View
            key={step}
            style={[styles.bar, { backgroundColor: step <= score ? palette[score] : colors.surfaceMuted }]}
          />
        ))}
        <Text variant="small" style={[styles.strengthLabel, { color: palette[score] }]}>
          {labels[score]}
        </Text>
      </View>
      <View style={styles.rules}>
        {PASSWORD_RULES.map((rule) => {
          const passed = rule.test(password);
          return (
            <View key={rule.id} style={styles.rule}>
              <Icon
                name={passed ? 'checkmark-circle' : 'ellipse-outline'}
                size={14}
                color={passed ? 'success' : 'textMuted'}
              />
              <Text variant="small" color={passed ? 'textSecondary' : 'textMuted'}>
                {rule.label}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

/** "or continue with" divider followed by Google and Apple buttons. */
export function SocialButtons({
  onPress,
  loadingProvider,
  disabled,
}: {
  onPress: (provider: SocialProvider) => void;
  loadingProvider?: SocialProvider | null;
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.social}>
      <View style={styles.dividerRow}>
        <View style={[styles.line, { backgroundColor: colors.border }]} />
        <Text variant="small" color="textMuted">
          or continue with
        </Text>
        <View style={[styles.line, { backgroundColor: colors.border }]} />
      </View>
      <View style={styles.socialRow}>
        <Button
          title="Google"
          variant="outline"
          icon="logo-google"
          onPress={() => onPress('google')}
          loading={loadingProvider === 'google'}
          disabled={disabled}
          style={styles.socialButton}
          accessibilityLabel="Continue with Google"
        />
        <Button
          title="Apple"
          variant="outline"
          icon="logo-apple"
          onPress={() => onPress('apple')}
          loading={loadingProvider === 'apple'}
          disabled={disabled}
          style={styles.socialButton}
          accessibilityLabel={Platform.OS === 'ios' ? 'Sign in with Apple' : 'Continue with Apple'}
        />
      </View>
    </View>
  );
}

/** Terms and privacy notice shown under auth forms. */
export function LegalNotice({ prefix = 'By continuing, you agree to our' }: { prefix?: string }) {
  return (
    <Text variant="small" color="textMuted" align="center">
      {prefix}{' '}
      <Text variant="small" color="primary" onPress={() => router.push('/terms')} accessibilityRole="link">
        Terms of Use
      </Text>{' '}
      and{' '}
      <Text variant="small" color="primary" onPress={() => router.push('/privacy-policy')} accessibilityRole="link">
        Privacy Policy
      </Text>
      .
    </Text>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: 8,
    marginBottom: 8,
  },
  headerIcon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  error: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 12,
  },
  errorBody: {
    flex: 1,
    gap: 4,
  },
  underline: {
    textDecorationLine: 'underline',
  },
  demo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 12,
  },
  demoBody: {
    flex: 1,
    gap: 6,
  },
  strength: {
    gap: 8,
    marginTop: -4,
  },
  bars: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  bar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  strengthLabel: {
    width: 52,
    textAlign: 'right',
  },
  rules: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 14,
    rowGap: 4,
  },
  rule: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  social: {
    gap: 16,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  line: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
  socialRow: {
    flexDirection: 'row',
    gap: 12,
  },
  socialButton: {
    flex: 1,
  },
});
