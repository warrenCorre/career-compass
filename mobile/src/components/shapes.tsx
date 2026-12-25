import { useEffect, type PropsWithChildren } from 'react';
import { StyleSheet, View, type DimensionValue, type ViewStyle } from 'react-native';
import Animated, {
  FadeIn,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { colors } from '@/lib/theme';

// Grey shapes in the place of what is loading, so that the screen doesn't jump when it arrives.

/** Groups the shapes. They wait a moment, so that a fast answer doesn't flash. */
export function Shapes({ children, style }: PropsWithChildren<{ style?: ViewStyle }>) {
  const light = useSharedValue(1);
  useEffect(() => {
    light.set(withRepeat(withTiming(0.45, { duration: 800 }), -1, true, undefined, ReduceMotion.System));
  }, [light]);
  const pulse = useAnimatedStyle(() => ({ opacity: light.get() }));
  return (
    <Animated.View
      entering={FadeIn.delay(150).duration(200)}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Loading"
    >
      <Animated.View style={[styles.group, style, pulse]}>{children}</Animated.View>
    </Animated.View>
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
  bar: { backgroundColor: colors.shape },
  card: {
    gap: 12,
    padding: 18,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
});
