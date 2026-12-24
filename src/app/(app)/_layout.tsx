import { Stack } from 'expo-router';

import { useAccountSync } from '@/hooks/useAccountSync';
import { useStackScreenOptions } from '@/navigation/stackOptions';

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function AppLayout() {
  useAccountSync();
  const screenOptions = useStackScreenOptions();

  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="search" options={{ headerShown: false, animation: 'fade' }} />
      <Stack.Screen name="products" options={{ title: 'Products' }} />
      <Stack.Screen name="product/[id]" options={{ title: '' }} />
      <Stack.Screen
        name="gallery"
        options={{ headerShown: false, presentation: 'fullScreenModal', animation: 'fade' }}
      />
      <Stack.Screen name="reviews/[productId]" options={{ title: 'Ratings & Reviews' }} />
      <Stack.Screen name="write-review" options={{ title: 'Write a review', presentation: 'modal' }} />
      <Stack.Screen name="coupons" options={{ title: 'Apply coupon', presentation: 'modal' }} />
      <Stack.Screen name="checkout" options={{ title: 'Checkout' }} />
      <Stack.Screen name="payment" options={{ title: 'Payment' }} />
      <Stack.Screen
        name="order-success"
        options={{ headerShown: false, gestureEnabled: false, animation: 'fade' }}
      />
      <Stack.Screen
        name="payment-failed"
        options={{ headerShown: false, gestureEnabled: false, animation: 'fade' }}
      />
      <Stack.Screen name="addresses/index" options={{ title: 'My addresses' }} />
      <Stack.Screen name="addresses/form" options={{ title: 'Add address' }} />
      <Stack.Screen name="orders/index" options={{ title: 'My orders' }} />
      <Stack.Screen name="orders/[id]/index" options={{ title: 'Order details' }} />
      <Stack.Screen name="orders/[id]/track" options={{ title: 'Track order' }} />
      <Stack.Screen name="orders/[id]/cancel" options={{ title: 'Cancel order' }} />
      <Stack.Screen name="orders/[id]/return" options={{ title: 'Return items' }} />
      <Stack.Screen name="edit-profile" options={{ title: 'Edit profile' }} />
      <Stack.Screen name="payment-methods" options={{ title: 'Saved payment methods' }} />
      <Stack.Screen name="notifications" options={{ title: 'Notifications' }} />
      <Stack.Screen name="help" options={{ title: 'Help & Support' }} />
    </Stack>
  );
}
