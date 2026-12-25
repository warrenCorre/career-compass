import { Bitter_800ExtraBold } from '@expo-google-fonts/bitter/800ExtraBold';
import { Figtree_400Regular } from '@expo-google-fonts/figtree/400Regular';
import { Figtree_600SemiBold } from '@expo-google-fonts/figtree/600SemiBold';
import { Figtree_700Bold } from '@expo-google-fonts/figtree/700Bold';
import { useFonts } from 'expo-font';
import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import symbols from 'expo-symbols/androidWeights/regular';
import { useEffect, useRef } from 'react';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { useReducedMotion } from 'react-native-reanimated';

import { Crash, Notice } from '@/components/state';
import { restoreSession } from '@/lib/api';
import { useSession } from '@/lib/hooks';
import { colors, corner } from '@/lib/theme';

SplashScreen.preventAutoHideAsync();

// A screen that breaks doesn't take the rest of the app with it.
export const unstable_settings = { screenErrorBoundary: Crash };

export default function RootLayout() {
  const { status, next } = useSession();
  const before = useRef(status);
  const still = useReducedMotion();
  const [fontsLoaded, fontError] = useFonts({
    Figtree_400Regular,
    Figtree_600SemiBold,
    Figtree_700Bold,
    Bitter_800ExtraBold,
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
    }, 100);
  }, [status, next]);

  if (!ready) return null;
  return (
    // The library can't tell that Expo Go draws behind the system bars, and leaves a white strip there.
    <KeyboardProvider statusBarTranslucent navigationBarTranslucent preserveEdgeToEdge>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: still ? 'none' : 'default',
          contentStyle: { backgroundColor: colors.white },
        }}
      >
        <Stack.Protected guard={status === 'signedIn'} redirectTo="welcome">
          <Stack.Screen name="(tabs)" options={{ animation: still ? 'none' : 'fade' }} />
          <Stack.Screen name="assessment" options={{ animation: still ? 'none' : 'fade_from_bottom' }} />
          <Stack.Screen name="compare" />
          <Stack.Screen name="settings/details" />
          <Stack.Screen name="settings/password" />
          <Stack.Screen name="settings/delete" />
        </Stack.Protected>
        <Stack.Protected guard={status === 'signedOut'} redirectTo="(tabs)">
          <Stack.Screen name="welcome" options={{ animation: still ? 'none' : 'fade' }} />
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
        <Stack.Screen
          name="sheet"
          options={({ route }) => ({
            presentation: 'formSheet',
            sheetAllowedDetents: (route.params as { long?: string } | undefined)?.long ? [0.6, 1] : 'fitToContents',
            sheetCornerRadius: 2 * corner,
          })}
        />
      </Stack>
      <Notice />
    </KeyboardProvider>
  );
}
