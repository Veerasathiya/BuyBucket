import Ionicons from '@expo/vector-icons/Ionicons';
import { useFonts } from 'expo-font';
import { SplashScreen, Stack } from 'expo-router';
import { useState } from 'react';

import { AnimatedSplash } from '@/components/brand/AnimatedSplash';
import { AppProviders } from '@/context/AppProviders';
import { useStoresHydrated } from '@/hooks/useStoresHydrated';
import { useStackScreenOptions } from '@/navigation/stackOptions';
import { selectIsAuthenticated, useAuthStore } from '@/store/authStore';
import { usePreferencesStore } from '@/store/preferencesStore';

export { ErrorBoundary } from 'expo-router';

// Keep the native splash up until persisted state and icon fonts are ready.
SplashScreen.preventAutoHideAsync();

export const unstable_settings = {
  anchor: '(app)',
};

function RootNavigator() {
  const isAuthenticated = useAuthStore(selectIsAuthenticated);
  const hasSeenOnboarding = usePreferencesStore((state) => state.hasSeenOnboarding);
  const screenOptions = useStackScreenOptions();

  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Protected guard={!isAuthenticated && !hasSeenOnboarding}>
        <Stack.Screen name="onboarding" options={{ headerShown: false, animation: 'fade' }} />
      </Stack.Protected>
      <Stack.Protected guard={!isAuthenticated && hasSeenOnboarding}>
        <Stack.Screen name="(auth)" options={{ headerShown: false, animation: 'fade' }} />
      </Stack.Protected>
      <Stack.Protected guard={isAuthenticated}>
        <Stack.Screen name="(app)" options={{ headerShown: false, animation: 'fade' }} />
      </Stack.Protected>
      <Stack.Screen name="privacy-policy" options={{ title: 'Privacy Policy' }} />
      <Stack.Screen name="terms" options={{ title: 'Terms of Use' }} />
      <Stack.Screen name="+not-found" options={{ title: 'Page not found' }} />
    </Stack>
  );
}

export default function RootLayout() {
  const hydrated = useStoresHydrated();
  const [fontsLoaded, fontError] = useFonts(Ionicons.font);
  // A font failure should not block the app; icons fall back to empty glyphs.
  const ready = hydrated && (fontsLoaded || Boolean(fontError));
  const [splashVisible, setSplashVisible] = useState(true);

  return (
    <AppProviders>
      {ready ? <RootNavigator /> : null}
      {splashVisible ? <AnimatedSplash ready={ready} onFinish={() => setSplashVisible(false)} /> : null}
    </AppProviders>
  );
}
