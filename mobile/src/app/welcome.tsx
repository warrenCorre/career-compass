import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Line } from 'react-native-svg';

import { Logo } from '@/components/logo';
import { Body, Button, Heading } from '@/components/ui';
import { colors } from '@/lib/theme';

const DIAL = 268;
const TICKS = Array.from({ length: 72 }, (_, i) => i);

/** A compass dial that swings around and settles, like a real one finding north. */
function Dial() {
  const turn = useSharedValue(-130);
  useEffect(() => {
    turn.set(
      withSpring(0, { stiffness: 18, damping: 4, mass: 1, reduceMotion: ReduceMotion.System }),
    );
  }, [turn]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.get()}deg` }] }));

  return (
    <View style={styles.dial} accessible accessibilityRole="image" accessibilityLabel="CareerCompass">
      <Animated.View style={[StyleSheet.absoluteFill, style]}>
        <Svg width={DIAL} height={DIAL} viewBox="-100 -100 200 200">
          {TICKS.map((i) => {
            const long = i % 9 === 0;
            return (
              <Line
                key={i}
                y1={-98}
                y2={i === 0 ? -76 : long ? -84 : -91}
                stroke={colors.white}
                strokeOpacity={long ? 1 : 0.45}
                strokeWidth={i === 0 ? 4 : long ? 2.2 : 1.2}
                strokeLinecap="round"
                transform={`rotate(${i * 5})`}
              />
            );
          })}
        </Svg>
      </Animated.View>
      <Logo size={132} color={colors.white} needle={colors.green} />
    </View>
  );
}

export default function Welcome() {
  const { top, bottom } = useSafeAreaInsets();
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingTop: top + 24, paddingBottom: bottom + 24 }]}
    >
      <StatusBar style="light" />
      <View style={styles.top}>
        <Dial />
      </View>
      <View style={styles.words}>
        <Heading style={styles.title}>Find the course that fits you</Heading>
        <Body style={styles.text}>
          CareerCompass helps you choose a college course based on what you like and what you&apos;re
          good at.
        </Body>
      </View>
      <View style={styles.actions}>
        <Button title="Create an account" kind="light" onPress={() => router.push('/signup')} />
        <Button title="Log in" onPress={() => router.push('/login')} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.green },
  content: { flexGrow: 1, paddingHorizontal: 24, gap: 28 },
  top: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  dial: { width: DIAL, height: DIAL, alignItems: 'center', justifyContent: 'center' },
  words: { gap: 10 },
  title: { color: colors.white, fontSize: 38, lineHeight: 42 },
  text: { color: colors.white, fontSize: 17, lineHeight: 25 },
  actions: { gap: 6 },
});
