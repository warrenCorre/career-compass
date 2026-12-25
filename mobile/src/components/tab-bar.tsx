import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { Body, Button, Heading, Icon } from '@/components/ui';
import { colors, fonts } from '@/lib/theme';

const TABS: Record<string, { title: string; icon: string }> = {
  index: { title: 'Dashboard', icon: 'dashboard' },
  courses: { title: 'Courses', icon: 'courses' },
  results: { title: 'Results', icon: 'results' },
  account: { title: 'Profile', icon: 'person' },
};

export function TabBar({ state, navigateToTab, insets }: BottomTabBarProps) {
  const [asking, setAsking] = useState(false);
  const tabs = state.routes.map((route, i) => {
    const { title, icon } = TABS[route.name];
    const on = state.index === i;
    const color = on ? colors.green : colors.muted;
    return (
      <Pressable
        key={route.key}
        accessibilityRole="tab"
        aria-selected={on}
        onPress={() => navigateToTab(route.key)}
        style={({ pressed }) => [styles.tab, pressed && styles.pressed]}
      >
        {on && <View style={styles.mark} />}
        <Icon name={icon} size={24} color={color} />
        <Text numberOfLines={1} style={[styles.title, { color }]}>
          {title}
        </Text>
      </Pressable>
    );
  });
  return (
    <View style={[styles.bar, { paddingBottom: insets.bottom }]}>
      {tabs.slice(0, 2)}
      <Assess onPress={() => setAsking(true)} />
      {tabs.slice(2)}
      <Ask visible={asking} close={() => setAsking(false)} />
    </View>
  );
}

function Assess({ onPress }: { onPress: () => void }) {
  const float = useSharedValue(0);
  useEffect(() => {
    float.set(
      withRepeat(
        withTiming(-4, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
        -1,
        true,
        undefined,
        ReduceMotion.System,
      ),
    );
  }, [float]);
  const floating = useAnimatedStyle(() => ({ transform: [{ translateY: float.get() }] }));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Take the assessment"
      onPress={onPress}
      style={({ pressed }) => [styles.tab, pressed && styles.pressed]}
    >
      <Animated.View style={[styles.round, floating]}>
        <Icon name="compass" size={30} color={colors.white} />
      </Animated.View>
      <Text numberOfLines={1} style={[styles.title, { color: colors.green }]}>
        Assess
      </Text>
    </Pressable>
  );
}

function Ask({ visible, close }: { visible: boolean; close: () => void }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
      <View style={styles.shade}>
        <View style={styles.popup} accessibilityViewIsModal>
          <View style={styles.popupIcon}>
            <Icon name="compass" size={44} color={colors.green} />
          </View>
          <Heading style={styles.popupTitle}>Ready to explore your path?</Heading>
          <Body style={styles.popupText}>
            Say how much each sentence sounds like you. Results you already have are kept.
          </Body>
          <View style={styles.popupButtons}>
            <Button
              title="Take the assessment"
              onPress={() => {
                close();
                router.push('/assessment');
              }}
            />
            <Button title="Not now" kind="quiet" onPress={close} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    borderTopWidth: 1.5,
    borderTopColor: colors.line,
    backgroundColor: colors.white,
  },
  tab: { flex: 1, height: 62, alignItems: 'center', justifyContent: 'flex-end', gap: 3, paddingBottom: 8 },
  pressed: { opacity: 0.6 },
  mark: { position: 'absolute', top: 0, width: 28, height: 3, borderRadius: 2, backgroundColor: colors.green },
  title: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 15 },
  round: {
    position: 'absolute',
    top: -26,
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 4,
    borderColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.green,
    boxShadow: '0 6px 12px rgba(74, 106, 59, 0.35)',
  },
  shade: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  popup: {
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
    padding: 24,
    borderRadius: 28,
    backgroundColor: colors.white,
  },
  popupIcon: {
    width: 76,
    height: 76,
    borderRadius: 38,
    marginBottom: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.greenSoft,
  },
  popupTitle: { fontSize: 21, lineHeight: 27, textAlign: 'center' },
  popupText: { marginTop: 8, marginBottom: 24, textAlign: 'center' },
  popupButtons: { alignSelf: 'stretch', gap: 10 },
});
