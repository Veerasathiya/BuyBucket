import { useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import { RemoteImage } from '@/components/ui/RemoteImage';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/context/ThemeContext';

export interface ImageGalleryProps {
  images: string[];
  title: string;
  /** Opens the full-screen zoomable viewer at the given image. */
  onOpen?: (index: number) => void;
}

/** Swipeable product images with page dots, shown at the top of the product page. */
export function ImageGallery({ images, title, onOpen }: ImageGalleryProps) {
  const { colors, radius } = useTheme();
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const height = Math.min(width, 440);

  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(event.nativeEvent.contentOffset.x / width);
    if (next !== index && next >= 0 && next < images.length) setIndex(next);
  };

  return (
    <View style={{ backgroundColor: colors.imageWell }}>
      <FlatList
        data={images}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item, itemIndex) => `${itemIndex}-${item}`}
        onScroll={onScroll}
        scrollEventThrottle={32}
        getItemLayout={(_, itemIndex) => ({ length: width, offset: width * itemIndex, index: itemIndex })}
        renderItem={({ item, index: itemIndex }) => (
          <Pressable
            onPress={() => onOpen?.(itemIndex)}
            accessibilityRole="imagebutton"
            accessibilityLabel={`${title}, image ${itemIndex + 1} of ${images.length}. Double tap to zoom`}
            style={{ width, height }}>
            <RemoteImage
              uri={item}
              style={styles.image}
              priority={itemIndex === 0 ? 'high' : 'normal'}
              recyclingKey={item}
            />
          </Pressable>
        )}
      />
      {images.length > 1 ? (
        <>
          <View style={[styles.counter, { backgroundColor: colors.surface, borderRadius: radius.pill }]}>
            <Text variant="small" color="textSecondary">
              {index + 1}/{images.length}
            </Text>
          </View>
          <View style={styles.dots} pointerEvents="none">
            {images.map((image, dotIndex) => (
              <View
                key={`${dotIndex}-${image}`}
                style={[
                  styles.dot,
                  dotIndex === index
                    ? { width: 18, backgroundColor: colors.primary }
                    : { backgroundColor: colors.borderStrong },
                ]}
              />
            ))}
          </View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  image: {
    flex: 1,
    margin: 28,
  },
  counter: {
    position: 'absolute',
    right: 14,
    bottom: 14,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  dots: {
    position: 'absolute',
    bottom: 18,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
