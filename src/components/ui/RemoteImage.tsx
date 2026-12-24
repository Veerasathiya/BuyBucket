import { Image, type ImageContentFit, type ImageStyle } from 'expo-image';
import type { StyleProp } from 'react-native';

export interface RemoteImageProps {
  uri: string | undefined;
  style?: StyleProp<ImageStyle>;
  contentFit?: ImageContentFit;
  /** Stable key so recycled list cells do not flash the previous image. */
  recyclingKey?: string;
  priority?: 'low' | 'normal' | 'high';
  accessibilityLabel?: string;
}

/**
 * Cached network image (memory + disk) with a fade-in. Product photos are transparent cut-outs,
 * so the image itself stays transparent and the parent provides the backdrop (`imageWell`).
 */
export function RemoteImage({ uri, style, contentFit = 'contain', recyclingKey, priority, accessibilityLabel }: RemoteImageProps) {
  return (
    <Image
      source={uri ? { uri } : undefined}
      style={style}
      contentFit={contentFit}
      transition={180}
      cachePolicy="memory-disk"
      recyclingKey={recyclingKey ?? uri}
      priority={priority}
      accessible={Boolean(accessibilityLabel)}
      accessibilityLabel={accessibilityLabel}
    />
  );
}
