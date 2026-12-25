import type { ErrorBoundaryProps } from 'expo-router';
import { useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { Text } from '@/components/text';
import { showDay } from '@/lib/assessment';
import { getNotice, subscribe } from '@/lib/notice';
import { colors, corner, space } from '@/lib/theme';

export function Problem({ message }: { message: string }) {
  return (
    <Text tone="danger" accessibilityRole="alert" accessibilityLiveRegion="polite">
      {message}
    </Text>
  );
}

type LoadingProps = { error?: string; retry: () => void; children?: ReactNode };

/** What a screen shows until its data is there: the shapes given to it, or a spinner. */
export function Loading({ error, retry, children }: LoadingProps) {
  if (!error) {
    return children ?? <ActivityIndicator color={colors.green} size="large" style={styles.spinner} />;
  }
  return (
    <View style={styles.failed}>
      <Text accessibilityRole="alert" accessibilityLiveRegion="polite">
        {error}
      </Text>
      <Button title="Try again" kind="outline" onPress={retry} />
    </View>
  );
}

/** Says that what is on screen comes from the phone, because it couldn't be renewed. */
export function Stale({ error, at }: { error?: string; at?: number }) {
  if (!error || !at) return null;
  return (
    <Text kind="small" tone="muted" accessibilityLiveRegion="polite">
      Can&apos;t update right now. This is from {showDay(new Date(at).toISOString())}.
    </Text>
  );
}

type EmptyProps = { title: string; text?: string; children?: ReactNode };

/** In place of a list with nothing in it. `children` is the way forward, such as a button. */
export function Empty({ title, text, children }: EmptyProps) {
  return (
    <View style={styles.empty}>
      <Text kind="title">{title}</Text>
      {text && <Text>{text}</Text>}
      {children && <View style={styles.way}>{children}</View>}
    </View>
  );
}

/** What is left when a screen breaks. The rest of the app keeps working. */
export function Crash({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <Screen>
      <Empty title="This screen has a problem" text="It's on our side, not yours. Your answers and saved courses are safe.">
        <Button title="Try again" onPress={retry} />
      </Empty>
    </Screen>
  );
}

/** Shows what `notify` says, above everything else. */
export function Notice() {
  const text = useSyncExternalStore(subscribe, getNotice, getNotice);
  const { bottom } = useSafeAreaInsets();
  if (!text) return null;
  return (
    <Animated.View
      key={text}
      entering={FadeIn.duration(150)}
      exiting={FadeOut.duration(75)}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[styles.notice, { bottom: bottom + 88 }]}
    >
      <Text kind="small" tone="white">
        {text}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  spinner: { marginVertical: 48 },
  failed: { gap: space.m, paddingVertical: space.s },
  empty: { gap: space.s, paddingVertical: space.l },
  way: { gap: space.s, marginTop: space.m },
  notice: {
    position: 'absolute',
    left: space.m,
    right: space.m,
    padding: space.l,
    borderRadius: corner,
    backgroundColor: colors.ink,
    pointerEvents: 'none',
  },
});
