import { StyleSheet, View } from 'react-native';

import { Level } from '@/components/match';
import { Peso, Text } from '@/components/text';
import { Touch } from '@/components/touch';
import { shortName } from '@/features/compare/names';
import type { CourseDetail } from '@/lib/api';
import type { CourseMatch } from '@/lib/assessment';
import { openCourse } from '@/lib/links';
import { colors, fonts, radius, space } from '@/lib/theme';

export type Side = CourseDetail & { fit?: CourseMatch };

/** The short answers next to each other. The name on top opens the course. */
export function Table({ courses }: { courses: Side[] }) {
  const rows = [
    {
      title: 'How it fits you',
      cell: ({ fit }: Side) => (fit ? <Level level={fit.level} short /> : <Text tone="muted">Not known yet</Text>),
    },
    {
      title: 'Average monthly pay in its industry',
      cell: ({ pay }: Side) =>
        pay ? (
          <Text kind="strong">
            <Peso amount={pay.monthly} />
          </Text>
        ) : (
          <Text tone="muted">No number</Text>
        ),
    },
    {
      title: 'Board exam after you graduate',
      cell: ({ exam }: Side) => <Text kind="strong">{exam ? 'Yes' : 'No'}</Text>,
    },
  ].filter((row, i) => i > 0 || courses.some(({ fit }) => fit));

  return (
    <View style={styles.table}>
      <View style={styles.line}>
        {courses.map(({ code, name }) => (
          <Touch
            key={code}
            accessibilityLabel={`${name}. Open the course`}
            onPress={() => openCourse(code)}
            style={styles.name}
            outer={styles.grow}
          >
            <Text kind="small" tone="green" style={styles.nameText}>
              {shortName(name)}
            </Text>
          </Touch>
        ))}
      </View>
      {rows.map(({ title, cell }) => (
        <View key={title} style={styles.row}>
          <Text kind="small" tone="muted" style={styles.title}>
            {title}
          </Text>
          <View style={styles.line}>
            {courses.map((course) => (
              <View key={course.code} accessible style={[styles.grow, styles.cell]}>
                {cell(course)}
              </View>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  table: { borderRadius: radius.m, overflow: 'hidden', backgroundColor: colors.white },
  line: { flexDirection: 'row', paddingHorizontal: space.s },
  name: { minHeight: 64, justifyContent: 'center', padding: space.s },
  nameText: { fontFamily: fonts.bold },
  row: { paddingVertical: space.m, borderTopWidth: 1, borderTopColor: colors.line },
  title: { paddingHorizontal: space.l },
  cell: { paddingHorizontal: space.s, paddingTop: space.xs },
});
