import {
  Figtree_400Regular,
  Figtree_600SemiBold,
  Figtree_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/figtree';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { restoreSession } from '@/lib/api';
import { useSession } from '@/lib/hooks';
import { colors, fonts } from '@/lib/theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const { status } = useSession();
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
          <Stack.Screen name="field/[id]" />
          <Stack.Screen name="course/[code]" />
          <Stack.Screen name="assessment" />
          <Stack.Screen name="schools" />
          <Stack.Screen name="aid" />
        </Stack.Protected>
        <Stack.Protected guard={status === 'signedOut'} redirectTo="(tabs)">
          <Stack.Screen name="welcome" options={{ headerShown: false }} />
          <Stack.Screen name="login" />
          <Stack.Screen name="signup" />
          <Stack.Screen name="forgot" />
        </Stack.Protected>
        <Stack.Screen name="privacy" />
      </Stack>
    </>
  );
}
