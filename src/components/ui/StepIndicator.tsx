import { Fragment } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/context/ThemeContext';

import { Icon } from './Icon';
import { Text } from './Text';

/** Checkout progress: Bag › Address › Payment. */
export function StepIndicator({ steps, current }: { steps: string[]; current: number }) {
  const { colors } = useTheme();
  return (
    <View style={styles.row} accessible accessibilityLabel={`Step ${current + 1} of ${steps.length}: ${steps[current]}`}>
      {steps.map((step, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <Fragment key={step}>
            {index > 0 ? (
              <View style={[styles.line, { backgroundColor: index <= current ? colors.primary : colors.border }]} />
            ) : null}
            <View style={styles.step}>
              <View
                style={[
                  styles.dot,
                  {
                    backgroundColor: done || active ? colors.primary : colors.surface,
                    borderColor: done || active ? colors.primary : colors.borderStrong,
                  },
                ]}>
                {done ? (
                  <Icon name="checkmark" size={13} color="onPrimary" />
                ) : (
                  <Text variant="tiny" color={active ? 'onPrimary' : 'textMuted'}>
                    {index + 1}
                  </Text>
                )}
              </View>
              <Text variant="small" color={active ? 'text' : 'textMuted'}>
                {step}
              </Text>
            </View>
          </Fragment>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'center',
    paddingVertical: 10,
  },
  step: {
    alignItems: 'center',
    gap: 4,
    width: 64,
  },
  dot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  line: {
    height: 2,
    flex: 1,
    maxWidth: 60,
    marginTop: 10,
    borderRadius: 1,
  },
});
