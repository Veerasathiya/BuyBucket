import { Image } from 'expo-image';
import { View } from 'react-native';

import { useTheme } from '@/context/ThemeContext';
import { initials } from '@/utils/format';

import { Text } from './Text';

export function Avatar({ name, uri, size = 56 }: { name: string; uri?: string; size?: number }) {
  const { colors } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${name}'s profile picture`}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}>
      {uri ? (
        <Image source={{ uri }} style={{ width: size, height: size }} contentFit="cover" />
      ) : (
        <Text style={{ color: colors.onPrimary, fontSize: size * 0.38, lineHeight: size * 0.46, fontWeight: '700' }}>
          {initials(name)}
        </Text>
      )}
    </View>
  );
}
