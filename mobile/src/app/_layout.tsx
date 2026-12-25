import {
  Figtree_400Regular,
  Figtree_600SemiBold,
  Figtree_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/figtree';
import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';

import { restoreSession } from '@/lib/api';
import { useSession } from '@/lib/hooks';
import { colors, fonts } from '@/lib/theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const { status, field } = useSession();
  const before = useRef(status);
  const [fontsLoaded, fontError] = useFonts({
    Figtree_400Regular,
    Figtree_600SemiBold,
    Figtree_800ExtraBold,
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
    // Pages that need no login stay open under the login screens, so start from the first screen.
    if (router.canDismiss()) router.dismissAll();
    router.replace(status === 'signedIn' ? '/' : '/welcome');
    if (field) router.push({ pathname: '/assessment', params: { field } });
  }, [status, field]);

  if (!ready) return null;
  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          title: '',
          headerShadowVisible: false,
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.green,
          headerTitleStyle: { fontFamily: fonts.bold, color: colors.ink },
          headerBackButtonDisplayMode: 'minimal',
          animation: 'fade',
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Protected guard={status === 'signedIn'} redirectTo="welcome">
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="assessment" />
        </Stack.Protected>
        <Stack.Protected guard={status === 'signedOut'} redirectTo="(tabs)">
          <Stack.Screen name="welcome" options={{ headerShown: false }} />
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
    </>
  );
}
