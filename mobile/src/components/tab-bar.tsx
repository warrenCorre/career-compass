import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { StyleSheet, View } from 'react-native';
import Svg, { G } from 'react-native-svg';

import { Needle } from '@/components/dial';
import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { Touch } from '@/components/touch';
import { useAssessment } from '@/lib/data';
import { openAssessment } from '@/lib/links';
import { hideNotice } from '@/lib/notice';
import { colors, fonts, space } from '@/lib/theme';

const TABS: Record<string, { title: string; icon: string }> = {
  index: { title: 'Home', icon: 'home' },
  courses: { title: 'Courses', icon: 'courses' },
  results: { title: 'Results', icon: 'results' },
  account: { title: 'Profile', icon: 'person' },
};

/** How far the arch rises above the bar. */
const RISE = 10;
const ARCH = 82;

/** The four main screens, with the assessment in the middle on a green arch. */
export function TabBar({ state, navigateToTab, insets }: BottomTabBarProps) {
  const { label } = useAssessment();
  const tabs = state.routes.map((route, i) => {
    const { title, icon } = TABS[route.name];
    const on = state.index === i;
    return (
      <Touch
        key={route.key}
        accessibilityRole="tab"
        accessibilityLabel={title}
        aria-selected={on}
        onPress={() => {
          hideNotice();
          navigateToTab(route.key);
        }}
        outer={styles.grow}
        style={styles.tab}
      >
        {on && <View style={styles.mark} />}
        <Icon name={on ? `${icon}On` : icon} color={on ? colors.ink : colors.muted} />
        <Text
          kind="caption"
          tone={on ? 'ink' : 'muted'}
          numberOfLines={1}
          maxFontSizeMultiplier={1.3}
          style={on && styles.titleOn}
        >
          {title}
        </Text>
      </Touch>
    );
  });
  return (
    <View style={[styles.bar, { paddingBottom: insets.bottom }]}>
      {tabs.slice(0, 2)}
      <View style={styles.middle}>
        <Touch
          accessibilityLabel={label}
          onPress={() => openAssessment()}
          dark
          outer={[styles.arch, { bottom: -insets.bottom }]}
          style={[styles.assess, { paddingBottom: insets.bottom + space.s }]}
        >
          <Svg width={34} height={34} viewBox="-9 -28 34 34" aria-hidden>
            <G transform="rotate(-60)">
              <Needle length={30} thick={4} />
            </G>
          </Svg>
          <Text kind="caption" tone="white" numberOfLines={1} maxFontSizeMultiplier={1.3} style={styles.titleOn}>
            Assess
          </Text>
        </Touch>
      </View>
      {tabs.slice(2)}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    paddingHorizontal: space.xs,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    backgroundColor: colors.white,
  },
  grow: { flex: 1 },
  tab: { minHeight: 64, alignItems: 'center', justifyContent: 'center', gap: 3 },
  mark: { position: 'absolute', top: 0, width: 40, height: 4, backgroundColor: colors.green },
  titleOn: { fontFamily: fonts.bold },
  middle: { width: ARCH + space.xs },
  arch: {
    position: 'absolute',
    top: -RISE,
    alignSelf: 'center',
    width: ARCH,
    borderTopLeftRadius: ARCH / 2,
    borderTopRightRadius: ARCH / 2,
    backgroundColor: colors.green,
  },
  assess: { flexGrow: 1, alignItems: 'center', justifyContent: 'flex-end', gap: space.xs },
});
