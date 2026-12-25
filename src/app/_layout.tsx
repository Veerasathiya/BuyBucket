import Ionicons from '@expo/vector-icons/Ionicons';
import { useFonts } from 'expo-font';
import { SplashScreen, Stack } from 'expo-router';
import { useState } from 'react';

import { AnimatedSplash } from '@/components/brand/AnimatedSplash';
import { AppProviders } from '@/context/AppProviders';
import { useStackScreenOptions } from '@/navigation/stackOptions';
import { selectIsAuthenticated, useAppSelector, useStoresHydrated } from '@/store';

export { ErrorBoundary } from 'expo-router';

// Keep the native splash up until persisted state and icon fonts are ready.
SplashScreen.preventAutoHideAsync();

export const unstable_settings = {
  anchor: '(app)',
};

function RootNavigator() {
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const hasSeenOnboarding = useAppSelector((state) => state.preferences.hasSeenOnboarding);
  const screenOptions = useStackScreenOptions();
  // The one group the user may see right now. Every guard redirects here, so a blocked route
  // (such as the launch URL "/" while signed out) opens the right screen instead of falling back
  // to an arbitrary root screen like Terms of Use.
  const home = { name: isAuthenticated ? '(app)' : hasSeenOnboarding ? '(auth)' : 'onboarding' };

  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Protected guard={!isAuthenticated && !hasSeenOnboarding} redirectTo={home}>
        <Stack.Screen name="onboarding" options={{ headerShown: false, animation: 'fade' }} />
      </Stack.Protected>
      <Stack.Protected guard={!isAuthenticated && hasSeenOnboarding} redirectTo={home}>
        <Stack.Screen name="(auth)" options={{ headerShown: false, animation: 'fade' }} />
      </Stack.Protected>
      <Stack.Protected guard={isAuthenticated} redirectTo={home}>
        <Stack.Screen name="(app)" options={{ headerShown: false, animation: 'fade' }} />
      </Stack.Protected>
      <Stack.Screen name="privacy-policy" options={{ title: 'Privacy Policy' }} />
      <Stack.Screen name="terms" options={{ title: 'Terms of Use' }} />
      <Stack.Screen name="+not-found" options={{ title: 'Page not found' }} />
    </Stack>
  );
}

/** Waits for persisted state and icon fonts, showing the animated splash meanwhile. */
function AppShell() {
  const hydrated = useStoresHydrated();
  const [fontsLoaded, fontError] = useFonts(Ionicons.font);
  // A font failure should not block the app; icons fall back to empty glyphs.
  const ready = hydrated && (fontsLoaded || Boolean(fontError));
  const [splashVisible, setSplashVisible] = useState(true);

  return (
    <>
      {ready ? <RootNavigator /> : null}
      {splashVisible ? <AnimatedSplash ready={ready} onFinish={() => setSplashVisible(false)} /> : null}
    </>
  );
}

export default function RootLayout() {
  return (
    <AppProviders>
      <AppShell />
    </AppProviders>
  );
}
