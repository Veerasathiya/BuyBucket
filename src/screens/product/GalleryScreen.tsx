import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ZoomableImage } from '@/components/product/ZoomableImage';
import { ErrorState, IconButton, LoadingState, RemoteImage, Text } from '@/components/ui';
import { useProduct } from '@/hooks/queries/catalog';

/** Full-screen, zoomable product images with a thumbnail strip. */
export default function GalleryScreen() {
  const params = useLocalSearchParams<{ productId?: string; index?: string }>();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const product = useProduct(params.productId);
  const listRef = useRef<FlatList<string>>(null);
  const initialIndex = Math.max(0, Number(params.index) || 0);
  const [index, setIndex] = useState(initialIndex);
  const [zoomed, setZoomed] = useState(false);

  const images = product.data?.images ?? [];
  const imageHeight = height - insets.top - insets.bottom - 160;

  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(event.nativeEvent.contentOffset.x / width);
    if (next !== index && next >= 0 && next < images.length) setIndex(next);
  };

  const goTo = (next: number) => {
    listRef.current?.scrollToOffset({ offset: next * width, animated: true });
    setIndex(next);
  };

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <Text variant="captionMedium" style={styles.counter}>
          {images.length ? `${index + 1} / ${images.length}` : ''}
        </Text>
        <IconButton name="close" variant="overlay" accessibilityLabel="Close gallery" onPress={() => router.back()} />
      </View>

      {product.isPending ? (
        <LoadingState />
      ) : product.isError ? (
        <ErrorState error={product.error} onRetry={() => product.refetch()} />
      ) : (
        <FlatList
          ref={listRef}
          data={images}
          horizontal
          pagingEnabled
          scrollEnabled={!zoomed}
          showsHorizontalScrollIndicator={false}
          initialScrollIndex={Math.min(initialIndex, Math.max(0, images.length - 1))}
          getItemLayout={(_, itemIndex) => ({ length: width, offset: width * itemIndex, index: itemIndex })}
          keyExtractor={(item, itemIndex) => `${itemIndex}-${item}`}
          onScroll={onScroll}
          scrollEventThrottle={32}
          renderItem={({ item, index: itemIndex }) => (
            <View style={[styles.page, { width }]}>
              <ZoomableImage
                uri={item}
                width={width}
                height={imageHeight}
                onZoomChange={setZoomed}
                accessibilityLabel={`${product.data?.title ?? 'Product'} image ${itemIndex + 1} of ${images.length}`}
              />
            </View>
          )}
        />
      )}

      {images.length > 1 ? (
        <View style={[styles.thumbs, { paddingBottom: insets.bottom + 12 }]}>
          {images.map((image, thumbIndex) => (
            <Pressable
              key={`${thumbIndex}-${image}`}
              onPress={() => goTo(thumbIndex)}
              accessibilityRole="button"
              accessibilityLabel={`Show image ${thumbIndex + 1}`}
              accessibilityState={{ selected: thumbIndex === index }}
              style={[styles.thumb, thumbIndex === index && styles.thumbActive]}>
              <RemoteImage uri={image} style={styles.thumbImage} />
            </Pressable>
          ))}
        </View>
      ) : null}
      {!zoomed ? (
        <Text variant="small" style={[styles.hint, { bottom: insets.bottom + (images.length > 1 ? 92 : 24) }]}>
          Pinch or double-tap to zoom
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0B0B10',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 8,
    zIndex: 2,
  },
  counter: {
    color: 'rgba(255, 255, 255, 0.8)',
  },
  page: {
    alignItems: 'center',
    justifyContent: 'center',
    // Light backdrop so transparent product cut-outs stay visible.
    backgroundColor: '#F4F5F9',
  },
  thumbs: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    paddingTop: 12,
  },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: 10,
    padding: 4,
    backgroundColor: '#F4F5F9',
    borderWidth: 2,
    borderColor: 'transparent',
    opacity: 0.6,
  },
  thumbActive: {
    borderColor: '#7A63FF',
    opacity: 1,
  },
  thumbImage: {
    flex: 1,
  },
  hint: {
    position: 'absolute',
    alignSelf: 'center',
    color: 'rgba(20, 20, 30, 0.55)',
  },
});
