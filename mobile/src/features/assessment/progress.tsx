import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { colors } from '@/lib/theme';

/** The needle and the progress line turn and grow together. */
export const TURN = { duration: 220, easing: Easing.out(Easing.cubic) };

/** How far the student is, from 0 to 1. */
export function ProgressBar({ done }: { done: number }) {
  const shown = useSharedValue(done);
  useEffect(() => {
    shown.set(withTiming(done, TURN));
  }, [shown, done]);
  const fill = useAnimatedStyle(() => ({ transform: [{ translateX: `${(shown.get() - 1) * 100}%` }] }));
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Progress"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(done * 100)}
      style={styles.track}
    >
      <Animated.View style={[styles.fill, fill]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 4, overflow: 'hidden', backgroundColor: colors.deep },
  fill: { height: 4, backgroundColor: colors.white },
});
