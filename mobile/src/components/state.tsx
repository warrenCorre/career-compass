import type { ErrorBoundaryProps } from 'expo-router';
import { useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { Screen } from '@/components/screen';
import { Text } from '@/components/text';
import { showDay } from '@/lib/assessment';
import { getNotice, subscribe } from '@/lib/notice';
import { colors, radius, space } from '@/lib/theme';

export function Problem({ message }: { message: string }) {
  return (
    <Text kind="strong" tone="danger" accessibilityRole="alert" accessibilityLiveRegion="polite">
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
      <Problem message={error} />
      <Button title="Try again" kind="outline" onPress={retry} />
    </View>
  );
}

/** Says that what is on screen comes from the phone, because it couldn't be renewed. */
export function Stale({ error, at }: { error?: string; at?: number }) {
  if (!error || !at) return null;
  return (
    <View style={styles.stale} accessibilityLiveRegion="polite">
      <Icon name="offline" size={20} color={colors.gold} />
      <Text kind="small" tone="gold" style={styles.grow}>
        Can&apos;t update right now. This is from {showDay(new Date(at).toISOString())}.
      </Text>
    </View>
  );
}

type EmptyProps = { icon: string; title: string; text: string; children?: ReactNode };

/** In place of a list with nothing in it. `children` is the way forward, such as a button. */
export function Empty({ icon, title, text, children }: EmptyProps) {
  return (
    <View style={styles.empty}>
      <Icon name={icon} size={40} color={colors.green} />
      <Text kind="title">{title}</Text>
      <Text tone="muted">{text}</Text>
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
      <Empty icon="info" title="This screen has a problem" text="It's on our side, not yours. Your answers and saved courses are safe.">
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
      entering={FadeIn.duration(200)}
      exiting={FadeOut.duration(150)}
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
  failed: { gap: space.l, paddingVertical: space.xl },
  grow: { flex: 1 },
  stale: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    padding: space.m,
    borderRadius: radius.s,
    backgroundColor: colors.goldSoft,
  },
  empty: { gap: space.s, padding: space.xl, borderRadius: radius.m, backgroundColor: colors.greenSoft },
  way: { gap: space.s, marginTop: space.m },
  notice: {
    position: 'absolute',
    left: space.l,
    right: space.l,
    padding: space.l,
    borderRadius: radius.s,
    backgroundColor: colors.ink,
    pointerEvents: 'none',
  },
});
