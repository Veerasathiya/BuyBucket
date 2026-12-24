import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/context/ThemeContext';

export function Divider({ spacing = 0, inset = 0, thick = false, style }: { spacing?: number; inset?: number; thick?: boolean; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        {
          height: thick ? 8 : StyleSheet.hairlineWidth,
          backgroundColor: thick ? colors.backgroundAlt : colors.border,
          marginVertical: spacing,
          marginLeft: inset,
        },
        style,
      ]}
    />
  );
}
