import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { CourseName } from '@/components/match';
import { Text } from '@/components/text';
import { Touch } from '@/components/touch';
import type { SavedCourse } from '@/lib/api';
import { tick } from '@/lib/haptics';
import { colors, space } from '@/lib/theme';

export const MOST = 3;

export type Choices = { title: string; courses: SavedCourse[] }[];

type Props = {
  choices: Choices;
  codes: string[];
  onChange: (codes: string[]) => void;
  onDone: () => void;
};

/** Two or three courses to put next to each other. */
export function Picker({ choices, codes, onChange, onDone }: Props) {
  const full = codes.length === MOST;
  return (
    <View style={styles.list}>
      <Text kind="small" tone="muted" accessibilityLiveRegion="polite" style={styles.side}>
        {full ? "That's 3. Take one off to choose another." : `${codes.length} chosen. Choose 2 or 3.`}
      </Text>
      {choices.map(({ title, courses }) => (
        <View key={title}>
          <Text kind="caption" tone="muted" style={styles.side}>
            {title}
          </Text>
          {courses.map((course) => {
            const on = codes.includes(course.code);
            const off = full && !on;
            return (
              <Touch
                key={course.code}
                accessibilityRole="checkbox"
                accessibilityLabel={course.name}
                aria-checked={on}
                disabled={off}
                onPress={() => {
                  tick();
                  onChange(on ? codes.filter((code) => code !== course.code) : [...codes, course.code]);
                }}
                style={styles.option}
                outer={off && styles.off}
              >
                <View style={[styles.box, on && styles.boxOn]}>
                  {on && <Icon name="check" size={18} color={colors.white} />}
                </View>
                <View style={styles.grow}>
                  <CourseName name={course.name} />
                </View>
              </Touch>
            );
          })}
        </View>
      ))}
      <View style={styles.side}>
        <Button title="Done" disabled={codes.length < 2} onPress={onDone} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.l },
  side: { paddingHorizontal: space.xl },
  grow: { flex: 1 },
  off: { opacity: 0.5 },
  option: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.l,
    paddingHorizontal: space.xl,
    paddingVertical: space.s,
  },
  box: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.outline,
  },
  boxOn: { borderColor: colors.green, backgroundColor: colors.green },
});
