import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { CourseLine } from '@/components/match';
import { Text } from '@/components/text';
import { Touch } from '@/components/touch';
import type { SavedCourse } from '@/lib/api';
import type { CourseMatch } from '@/lib/assessment';
import { tick } from '@/lib/haptics';
import { colors, edge, space } from '@/lib/theme';

export const MOST = 3;

export type Choices = { title: string; courses: (SavedCourse & { level?: CourseMatch['level'] })[] }[];

const countText = (count: number) => {
  if (count === MOST) return "That's 3. Take one off to choose another.";
  return count === 2 ? '2 chosen. You can add one more.' : `${count} chosen. Choose 2 or 3.`;
};

type Props = {
  choices: Choices;
  /** The ones that are chosen when the sheet opens. */
  start: string[];
  /** Tells the screen below about every tap, so that the choice holds however the sheet closes. */
  onChange: (codes: string[]) => void;
};

/** Two or three courses to compare, in a sheet. */
export function Picker({ choices, start, onChange }: Props) {
  const [codes, setCodes] = useState(start);
  const [refused, setRefused] = useState<string>();

  const toggle = (code: string) => {
    const on = codes.includes(code);
    if (!on && codes.length === MOST) return setRefused(code);
    const next = on ? codes.filter((one) => one !== code) : [...codes, code];
    tick();
    setRefused(undefined);
    setCodes(next);
    onChange(next);
  };

  return (
    <>
      <Text tone="muted" accessibilityLiveRegion="polite" style={styles.count}>
        {countText(codes.length)}
      </Text>
      {choices.map(({ title, courses }) => (
        <View key={title}>
          <Text kind="heading" style={styles.title}>
            {title}
          </Text>
          {courses.map((course) => {
            const on = codes.includes(course.code);
            return (
              <Touch
                key={course.code}
                accessibilityRole="checkbox"
                accessibilityLabel={course.name}
                aria-checked={on}
                onPress={() => toggle(course.code)}
                style={styles.option}
              >
                <View style={[styles.box, on && styles.boxOn]}>
                  {on && <Icon name="check" size={18} color={colors.white} />}
                </View>
                <View style={styles.grow}>
                  <CourseLine name={course.name} level={course.level} />
                  {refused === course.code && (
                    <Text kind="small" tone="danger" accessibilityRole="alert" accessibilityLiveRegion="polite">
                      You already have 3. Take one off first.
                    </Text>
                  )}
                </View>
              </Touch>
            );
          })}
        </View>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  count: { paddingHorizontal: edge, paddingBottom: space.s },
  title: { paddingHorizontal: edge, paddingTop: space.m, paddingBottom: space.xs },
  grow: { flex: 1 },
  option: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.l,
    paddingHorizontal: edge,
    paddingVertical: space.s,
  },
  box: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 4,
    borderWidth: 2,
    borderColor: colors.outline,
  },
  boxOn: { borderColor: colors.ink, backgroundColor: colors.ink },
});
