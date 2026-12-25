import { router } from 'expo-router';
import { useEffect } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Background } from '@/components/background';
import { Logo } from '@/components/logo';
import { Body, Button, Heading } from '@/components/ui';
import { colors } from '@/lib/theme';

export default function Welcome() {
  const { top, bottom } = useSafeAreaInsets();
  const float = useSharedValue(0);
  useEffect(() => {
    float.set(
      withRepeat(
        withTiming(-14, { duration: 3000, easing: Easing.inOut(Easing.sin) }),
        -1,
        true,
        undefined,
        ReduceMotion.System,
      ),
    );
  }, [float]);
  const floating = useAnimatedStyle(() => ({ transform: [{ translateY: float.get() }] }));

  return (
    <View style={styles.screen}>
      <Background />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: top + 24, paddingBottom: bottom + 24 }]}
      >
        <View style={styles.middle}>
          <Animated.View style={floating}>
            <Logo size={128} color={colors.ink} needle={colors.white} />
          </Animated.View>
          <Animated.View entering={FadeInDown.delay(200).duration(500)}>
            <Heading style={styles.title}>CareerCompass</Heading>
          </Animated.View>
          <Animated.View entering={FadeInDown.delay(400).duration(500)}>
            <Body style={styles.text}>
              Discover the college course that fits what you like and what you&apos;re good at.
            </Body>
          </Animated.View>
        </View>
        <Animated.View entering={FadeInDown.delay(600).duration(500)} style={styles.actions}>
          <Button title="Create an account" onPress={() => router.push('/signup')} />
          <Button title="Log in" kind="outline" onPress={() => router.push('/login')} />
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: 28 },
  middle: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, paddingVertical: 32 },
  title: { marginTop: 16, fontSize: 38, lineHeight: 46, textAlign: 'center', color: colors.green },
  text: { fontSize: 17, lineHeight: 25, textAlign: 'center' },
  actions: { gap: 12 },
});
