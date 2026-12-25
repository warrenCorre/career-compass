import type { PropsWithChildren } from 'react';
import { StyleSheet, View, type DimensionValue, type ViewStyle } from 'react-native';

import { Text } from '@/components/text';
import { useLate } from '@/lib/late';
import { colors, corner, edge, space } from '@/lib/theme';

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

export function Bar({ width = '100%', height = 14, round = 4, style }: BarProps) {
  return <View style={[styles.bar, { width, height, borderRadius: round }, style]} />;
}

/** Stands in for rows of a list, with half a dial at the side for matches. */
export function RowShapes({ count = 5, dials }: { count?: number; dials?: boolean }) {
  return (
    <Shapes style={styles.rows}>
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={styles.row}>
          {dials && <View style={styles.dial} />}
          <View style={[styles.lines, dials && styles.after]}>
            <Bar width={i % 2 ? '52%' : '66%'} height={16} />
            <Bar width="40%" />
          </View>
        </View>
      ))}
    </Shapes>
  );
}

const styles = StyleSheet.create({
  group: { gap: space.l },
  hidden: { opacity: 0 },
  slow: { marginBottom: space.m },
  bar: { backgroundColor: colors.shape },
  rows: { gap: 0 },
  row: { height: 72, justifyContent: 'center' },
  dial: {
    position: 'absolute',
    left: -edge,
    width: 26,
    height: 52,
    borderTopRightRadius: 26,
    borderBottomRightRadius: 26,
    backgroundColor: colors.shape,
  },
  lines: { gap: space.s },
  after: { marginLeft: corner + edge },
});
