import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

// Sizes and places are shares of the screen's width and height.
const ORBS = [
  { size: 0.9, color: '#4A6A3B', opacity: 0.11, seconds: 20, x: 0.37, y: -0.12, move: 42 },
  { size: 0.75, color: '#A3C9A8', opacity: 0.16, seconds: 26, x: -0.22, y: 0.76, move: -34 },
  { size: 0.55, color: '#F4E3C6', opacity: 0.2, seconds: 22, x: 0.1, y: 0.36, move: 42 },
  { size: 0.24, color: '#7FB069', opacity: 0.1, seconds: 17, x: 0.86, y: 0.6, move: -34 },
];

function Orb({ size, color, opacity, seconds, x, y, move }: (typeof ORBS)[number]) {
  const { width, height } = useWindowDimensions();
  const drift = useSharedValue(0);
  useEffect(() => {
    drift.set(
      withRepeat(
        withTiming(1, { duration: seconds * 1000, easing: Easing.inOut(Easing.sin) }),
        -1,
        true,
        undefined,
        ReduceMotion.System,
      ),
    );
  }, [drift, seconds]);
  const moving = useAnimatedStyle(() => ({
    transform: [{ translateX: drift.get() * move }, { translateY: drift.get() * move * 0.8 }],
  }));
  const side = width * size;
  const place = { width: side, height: side, left: width * x, top: height * y };
  return (
    <Animated.View
      style={[styles.orb, place, { borderRadius: side / 2, backgroundColor: color, opacity }, moving]}
    />
  );
}

/** Soft circles that drift behind a screen. */
export function Background() {
  return (
    <View style={styles.fill} aria-hidden>
      {ORBS.map((orb) => (
        <Orb key={orb.color} {...orb} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { ...StyleSheet.absoluteFill, overflow: 'hidden', pointerEvents: 'none' },
  orb: { position: 'absolute' },
});
