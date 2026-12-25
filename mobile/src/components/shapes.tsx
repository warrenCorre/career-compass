import type { PropsWithChildren } from 'react';
import { StyleSheet, View, type DimensionValue, type ViewStyle } from 'react-native';

import { Text } from '@/components/text';
import { useLate } from '@/lib/late';
import { colors } from '@/lib/theme';

// Grey shapes in the place of what is loading, so that the screen doesn't jump when it arrives.

/** Groups the shapes. They stay away at first, so that a fast answer doesn't flash. */
export function Shapes({ children, style }: PropsWithChildren<{ style?: ViewStyle }>) {
  const shown = useLate(300);
  const slow = useLate(4000);
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel="Loading">
      {slow && (
        <Text kind="small" tone="muted" accessibilityLiveRegion="polite" style={styles.slow}>
          This is taking longer than usual. Still trying.
        </Text>
      )}
      <View style={[styles.group, style, !shown && styles.hidden]}>{children}</View>
    </View>
  );
}

type BarProps = { width?: DimensionValue; height?: number; round?: number; style?: ViewStyle };

export function Bar({ width = '100%', height = 14, round = 8, style }: BarProps) {
  return <View style={[styles.bar, { width, height, borderRadius: round }, style]} />;
}

/** Stands in for a white card. */
export function CardShape({ lines = 3 }: { lines?: number }) {
  return (
    <View style={styles.card}>
      <Bar width="45%" height={18} />
      <Bar width="85%" height={22} />
      {Array.from({ length: lines }, (_, i) => (
        <Bar key={i} width={i === lines - 1 ? '60%' : '100%'} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: 16 },
  hidden: { opacity: 0 },
  slow: { marginBottom: 12 },
  bar: { backgroundColor: colors.shape },
  card: {
    gap: 12,
    padding: 18,
    borderRadius: 20,
    backgroundColor: colors.white,
  },
});
