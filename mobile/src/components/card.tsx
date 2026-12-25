import type { PropsWithChildren } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Icon } from '@/components/ui';
import { LEVELS, type CourseMatch } from '@/lib/assessment';
import { colors, fonts } from '@/lib/theme';

type CardProps = PropsWithChildren<{ icon?: string; tint?: string; title?: string; place?: number }>;

/** A white card that slides in. Cards lower on the screen, with a higher `place`, come later. */
export function Card({ icon, tint = colors.green, title, place = 0, children }: CardProps) {
  return (
    <Animated.View entering={FadeInDown.delay(place * 70).duration(350)} style={styles.card}>
      {title && (
        <View style={styles.header}>
          {icon && <Icon name={icon} size={20} color={tint} />}
          <Text accessibilityRole="header" style={styles.title}>
            {title}
          </Text>
        </View>
      )}
      {children}
    </Animated.View>
  );
}

const looks = {
  strong: { color: colors.greenDark, backgroundColor: colors.greenSoft },
  good: { color: colors.blue, backgroundColor: colors.blueSoft },
  possible: { color: colors.gold, backgroundColor: colors.goldSoft },
};

export function Level({ level }: Pick<CourseMatch, 'level'>) {
  return <Text style={[styles.level, looks[level]]}>{LEVELS[level]}</Text>;
}

const styles = StyleSheet.create({
  card: {
    padding: 18,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  title: { flex: 1, fontFamily: fonts.bold, fontSize: 17, lineHeight: 23, color: colors.ink },
  level: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    overflow: 'hidden',
    fontFamily: fonts.bold,
    fontSize: 12,
    lineHeight: 16,
  },
});
