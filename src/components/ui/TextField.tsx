import { useRef, useState, type ReactNode, type Ref } from 'react';
import {
  Pressable,
  TextInput,
  View,
  type StyleProp,
  type TextInputInstance,
  type TextInputProps,
  type ViewInstance,
  type ViewStyle,
} from 'react-native';

import { useTheme } from '@/context/ThemeContext';
import { makeStyles } from '@/theme';
import type { IconName } from '@/types';

import { Icon } from './Icon';
import { useRevealOnFocus } from './Screen';
import { Text } from './Text';

export interface TextFieldProps extends TextInputProps {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: IconName;
  /** Fixed text before the input, e.g. "+91". */
  prefix?: string;
  rightElement?: ReactNode;
  /** Adds a show/hide toggle and hides the value by default. */
  password?: boolean;
  /** Shows "12/60" under the field (requires maxLength). */
  showCount?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
  ref?: Ref<TextInputInstance>;
}

export function TextField({
  label,
  error,
  hint,
  leftIcon,
  prefix,
  rightElement,
  password = false,
  showCount = false,
  containerStyle,
  multiline,
  editable = true,
  onFocus,
  onBlur,
  value,
  maxLength,
  ref,
  ...inputProps
}: TextFieldProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);
  const container = useRef<ViewInstance>(null);
  const reveal = useRevealOnFocus();

  const borderColor = error ? colors.danger : focused ? colors.primary : colors.border;

  return (
    <View ref={container} style={[styles.container, containerStyle]}>
      {label ? (
        <Text variant="captionMedium" color="textSecondary" style={styles.label}>
          {label}
        </Text>
      ) : null}
      <View
        style={[
          styles.field,
          multiline && styles.fieldMultiline,
          { borderColor, backgroundColor: editable ? colors.inputBackground : colors.surfaceMuted },
          focused && { backgroundColor: colors.surface },
        ]}>
        {leftIcon ? <Icon name={leftIcon} size={19} color={focused ? 'primary' : 'textMuted'} /> : null}
        {prefix ? (
          <View style={styles.prefix}>
            <Text variant="bodyMedium" color="text">
              {prefix}
            </Text>
            <View style={[styles.prefixDivider, { backgroundColor: colors.border }]} />
          </View>
        ) : null}
        <TextInput
          ref={ref}
          {...inputProps}
          value={value}
          maxLength={maxLength}
          editable={editable}
          multiline={multiline}
          secureTextEntry={password ? hidden : inputProps.secureTextEntry}
          placeholderTextColor={colors.textMuted}
          selectionColor={colors.primary}
          cursorColor={colors.primary}
          maxFontSizeMultiplier={1.4}
          accessibilityLabel={inputProps.accessibilityLabel ?? label}
          accessibilityHint={error ?? inputProps.accessibilityHint}
          onFocus={(event) => {
            setFocused(true);
            // Inside a FormScrollView: keep the label, field and error visible above the keyboard.
            reveal?.(container.current);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={[styles.input, multiline && styles.inputMultiline, { color: colors.text }]}
        />
        {password ? (
          <Pressable
            onPress={() => setHidden((current) => !current)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}>
            <Icon name={hidden ? 'eye-outline' : 'eye-off-outline'} size={20} color="textMuted" />
          </Pressable>
        ) : null}
        {rightElement}
      </View>
      {error || hint || (showCount && maxLength) ? (
        <View style={styles.footer}>
          {error ? (
            <View style={styles.errorRow}>
              <Icon name="alert-circle" size={14} color="danger" />
              <Text variant="small" color="danger" style={styles.flex}>
                {error}
              </Text>
            </View>
          ) : hint ? (
            <Text variant="small" color="textMuted" style={styles.flex}>
              {hint}
            </Text>
          ) : (
            <View style={styles.flex} />
          )}
          {showCount && maxLength ? (
            <Text variant="small" color="textMuted">
              {(value ?? '').length}/{maxLength}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  container: {
    gap: 6,
  },
  label: {
    marginLeft: 2,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 52,
    paddingHorizontal: 14,
    borderRadius: theme.radius.md,
    borderWidth: 1.5,
  },
  fieldMultiline: {
    alignItems: 'flex-start',
    paddingVertical: 12,
  },
  prefix: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  prefixDivider: {
    width: 1,
    height: 22,
  },
  input: {
    flex: 1,
    alignSelf: 'stretch',
    fontSize: 16,
    paddingVertical: 0,
  },
  inputMultiline: {
    minHeight: 110,
    textAlignVertical: 'top',
    paddingTop: 2,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginHorizontal: 2,
  },
  errorRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  flex: {
    flex: 1,
  },
}));
