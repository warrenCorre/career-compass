import { Figtree_400Regular } from '@expo-google-fonts/figtree/400Regular';
import { Figtree_600SemiBold } from '@expo-google-fonts/figtree/600SemiBold';
import { Figtree_800ExtraBold } from '@expo-google-fonts/figtree/800ExtraBold';
import { useFonts } from 'expo-font';
import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import symbols from 'expo-symbols/androidWeights/regular';
import { useEffect, useRef } from 'react';
import { KeyboardProvider } from 'react-native-keyboard-controller';

import { Crash, Notice } from '@/components/state';
import { restoreSession } from '@/lib/api';
import { useSession } from '@/lib/hooks';
import { colors } from '@/lib/theme';

SplashScreen.preventAutoHideAsync();

// A screen that breaks doesn't take the rest of the app with it.
export const unstable_settings = { screenErrorBoundary: Crash };

export default function RootLayout() {
  const { status, next } = useSession();
  const before = useRef(status);
  const [fontsLoaded, fontError] = useFonts({
    Figtree_400Regular,
    Figtree_600SemiBold,
    Figtree_800ExtraBold,
    // The icons, so that they aren't missing on the first screen.
    [symbols.name]: symbols.font,
  });
  const ready = (fontsLoaded || !!fontError) && status !== 'loading';

  useEffect(() => {
    restoreSession();
  }, []);
  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  useEffect(() => {
    const cameFrom = before.current;
    before.current = status;
    if (cameFrom === 'loading' || cameFrom === status) return;
    // The router first has to take away the screens that are now closed to them.
    setTimeout(() => {
      // Pages that need no login stay open under the login screens, so start from the first screen.
      if (router.canDismiss()) router.dismissAll();
      router.replace(status === 'signedIn' ? '/' : '/welcome');
      if (next) router.navigate(next);
    });
  }, [status, next]);

  if (!ready) return null;
  return (
    <KeyboardProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.page } }}
      >
        <Stack.Protected guard={status === 'signedIn'} redirectTo="welcome">
          <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
          <Stack.Screen name="assessment" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="compare" />
          <Stack.Screen name="settings/details" />
          <Stack.Screen name="settings/password" />
          <Stack.Screen name="settings/delete" />
        </Stack.Protected>
        <Stack.Protected guard={status === 'signedOut'} redirectTo="(tabs)">
          <Stack.Screen name="welcome" options={{ animation: 'fade' }} />
          <Stack.Screen name="explore" />
          <Stack.Screen name="login" />
          <Stack.Screen name="signup" />
          <Stack.Screen name="forgot" />
        </Stack.Protected>
        <Stack.Screen name="field/[id]" />
        <Stack.Screen name="course/[code]" />
        <Stack.Screen name="schools" />
        <Stack.Screen name="aid" />
        <Stack.Screen name="privacy" />
      </Stack>
      <Notice />
    </KeyboardProvider>
  );
}
