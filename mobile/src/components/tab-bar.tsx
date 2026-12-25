import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { Touch } from '@/components/touch';
import { useAssessment } from '@/lib/data';
import { openAssessment } from '@/lib/links';
import { hideNotice } from '@/lib/notice';
import { colors, radius, space } from '@/lib/theme';

const TABS: Record<string, { title: string; icon: string }> = {
  index: { title: 'Home', icon: 'dashboard' },
  courses: { title: 'Courses', icon: 'courses' },
  results: { title: 'Results', icon: 'results' },
  account: { title: 'Profile', icon: 'person' },
};

/** The four main screens, with the assessment raised in the middle. */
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
        corners={radius.s}
        outer={styles.place}
        style={styles.tab}
      >
        <View style={[styles.pill, on && styles.pillOn]}>
          <Icon name={icon} size={24} color={on ? colors.green : colors.muted} />
        </View>
        <Text kind="caption" tone={on ? 'green' : 'muted'} numberOfLines={1} maxFontSizeMultiplier={1.3}>
          {title}
        </Text>
      </Touch>
    );
  });
  return (
    <View style={[styles.bar, { paddingBottom: insets.bottom }]}>
      {tabs.slice(0, 2)}
      <View style={styles.place}>
        <View style={styles.round}>
          <Touch
            accessibilityLabel={label}
            onPress={() => openAssessment()}
            corners={radius.full}
            dark
            style={styles.assess}
          >
            <Icon name="compass" size={30} color={colors.white} />
          </Touch>
        </View>
        <View style={styles.tab} aria-hidden>
          <Text kind="caption" tone="muted" numberOfLines={1} maxFontSizeMultiplier={1.3}>
            Assess
          </Text>
        </View>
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
  place: { flex: 1 },
  tab: {
    minHeight: 64,
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: space.xs,
    paddingBottom: space.s,
  },
  pill: { width: 56, height: 32, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  pillOn: { backgroundColor: colors.greenSoft },
  round: {
    position: 'absolute',
    zIndex: 1,
    top: -22,
    alignSelf: 'center',
    borderWidth: 4,
    borderColor: colors.white,
    borderRadius: radius.full,
    backgroundColor: colors.white,
  },
  assess: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.green },
});
