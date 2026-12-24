import { useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, View, type TextInputInstance } from 'react-native';

import { useTheme } from '@/context/ThemeContext';
import { makeStyles } from '@/theme';

import { Text } from './Text';

export interface OtpInputProps {
  value: string;
  onChange: (value: string) => void;
  /** Called once all digits are entered. */
  onComplete?: (value: string) => void;
  length?: number;
  error?: boolean;
  autoFocus?: boolean;
  disabled?: boolean;
}

/**
 * One-time-code input rendered as separate boxes. A single hidden TextInput receives the
 * keystrokes, so paste and SMS autofill (iOS "From Messages", Android SMS suggestions) work.
 */
export function OtpInput({ value, onChange, onComplete, length = 6, error, autoFocus = true, disabled }: OtpInputProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  const inputRef = useRef<TextInputInstance>(null);
  const [focused, setFocused] = useState(false);

  const handleChange = (text: string) => {
    const digits = text.replace(/\D/g, '').slice(0, length);
    onChange(digits);
    if (digits.length === length) onComplete?.(digits);
  };

  return (
    <Pressable
      onPress={() => inputRef.current?.focus()}
      accessibilityRole="none"
      style={styles.container}
      disabled={disabled}>
      <View style={styles.boxes} pointerEvents="none">
        {Array.from({ length }, (_, index) => {
          const digit = value[index] ?? '';
          const active = focused && index === Math.min(value.length, length - 1);
          return (
            <View
              key={index}
              style={[
                styles.box,
                {
                  borderColor: error ? colors.danger : active ? colors.primary : digit ? colors.borderStrong : colors.border,
                  backgroundColor: active ? colors.surface : colors.inputBackground,
                },
              ]}>
              <Text variant="h2">{digit}</Text>
              {active && !digit ? <View style={[styles.caret, { backgroundColor: colors.primary }]} /> : null}
            </View>
          );
        })}
      </View>
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={handleChange}
        maxLength={length}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete={Platform.OS === 'android' ? 'sms-otp' : 'one-time-code'}
        autoFocus={autoFocus}
        editable={!disabled}
        caretHidden
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        accessibilityLabel={`Verification code, ${length} digits`}
        style={styles.hiddenInput}
      />
    </Pressable>
  );
}

const useStyles = makeStyles((theme) => ({
  container: {
    alignSelf: 'stretch',
  },
  boxes: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  box: {
    flex: 1,
    maxWidth: 54,
    aspectRatio: 0.86,
    borderRadius: theme.radius.md,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  caret: {
    position: 'absolute',
    width: 2,
    height: 24,
    borderRadius: 1,
  },
  hiddenInput: {
    ...StyleSheet.absoluteFill,
    opacity: 0.011,
    color: 'transparent',
  },
}));
