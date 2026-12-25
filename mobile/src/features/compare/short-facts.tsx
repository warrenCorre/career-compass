import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Group, Section } from '@/components/list';
import { Peso, Text } from '@/components/text';
import { groupBy } from '@/features/compare/same';
import { everyOne, Name, type Side } from '@/features/compare/side';
import { INDUSTRIES, payIsAbout } from '@/lib/pay';
import { edge, space } from '@/lib/theme';

type Fact = {
  title: string;
  /** Two courses with the same text here have the same answer. */
  answer: (course: Side) => string;
  value: (course: Side) => ReactNode;
  /** Under an answer. When all courses have that answer, it stands alone. */
  detail: (courses: Side[], alone?: boolean) => string | undefined;
  /** Said once, before answers that differ. */
  note?: string;
};

/** The industry that a pay average is about, and who it leaves out. */
function industryOf(industry: string | null) {
  if (!industry) return 'All industries';
  const { name, leftOut } = INDUSTRIES[industry] ?? { name: industry };
  const plain = name[0].toUpperCase() + name.slice(1);
  return leftOut ? `${plain}. ${leftOut}` : plain;
}

const examsOf = (courses: Side[]) => [...new Set(courses.flatMap(({ exam }) => exam?.name ?? []))];

/** Facts with an answer of a word or a number. */
export function ShortFacts({ courses }: { courses: Side[] }) {
  const year = courses.find(({ pay }) => pay)?.pay?.year;
  const facts: Fact[] = [
    {
      title: year ? `Average monthly pay, ${year}` : 'Average monthly pay',
      answer: ({ pay }) => (pay ? `${pay.industry} ${pay.monthly}` : ''),
      value: ({ pay }) => (pay ? <Peso amount={pay.monthly} /> : 'No number yet'),
      detail: ([{ pay }], alone) => {
        if (!pay) return undefined;
        return alone ? `${payIsAbout(pay.industry)} Not a starting salary.` : industryOf(pay.industry);
      },
      note: 'Averages for all full-time workers in an industry, not starting salaries.',
    },
    {
      title: 'Board exam',
      answer: ({ exam }) => (exam ? 'Yes' : 'None found'),
      // The data can't tell that there is none, only that PRC's schedule has none.
      value: ({ exam }) => (exam ? 'Yes' : 'None found'),
      detail: (some) => (examsOf(some).length ? `For ${examsOf(some).join(', ')}` : undefined),
    },
  ];
  const answers = facts.map((fact) => ({ ...fact, groups: groupBy(courses, fact.answer) }));
  const same = answers.filter(({ groups }) => groups.length === 1);
  return (
    <>
      {answers
        .filter(({ groups }) => groups.length > 1)
        .map(({ title, groups, value, detail, note }) => (
          <Section key={title} title={title}>
            {note && (
              <Text kind="small" tone="muted">
                {note}
              </Text>
            )}
            <Group>
              {groups.map(({ answer, items }) => (
                <Answer key={answer} courses={items} among={courses} value={value(items[0])} detail={detail(items)} />
              ))}
            </Group>
          </Section>
        ))}
      {same.length > 0 && courses.length > 1 && (
        <Section title={`The same for ${everyOne(courses).toLowerCase()}`}>
          <Group>
            {same.map(({ title, value, detail }) => (
              <Answer
                key={title}
                title={title}
                value={value(courses[0])}
                detail={detail(courses, true)}
              />
            ))}
          </Group>
        </Section>
      )}
    </>
  );
}

type AnswerProps = {
  /** The fact, when the answer is the same for every course. */
  title?: string;
  /** The courses with this answer. */
  courses?: Side[];
  among?: Side[];
  value: ReactNode;
  detail?: string;
};

function Answer({ title, courses = [], among = [], value, detail }: AnswerProps) {
  return (
    <View style={styles.answer}>
      <View style={styles.line}>
        <View style={styles.names}>
          {title && <Text kind="strong">{title}</Text>}
          {courses.map((course) => (
            <Name key={course.code} course={course} among={among} />
          ))}
        </View>
        <Text kind="heading" accessibilityRole="none" style={styles.value}>
          {value}
        </Text>
      </View>
      {detail && (
        <Text kind="small" tone="muted">
          {detail}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  answer: { gap: space.xs, paddingHorizontal: edge, paddingVertical: space.s },
  line: { flexDirection: 'row', gap: space.m },
  names: { flex: 1, gap: space.xs },
  // Larger letters, on the same line as the name.
  value: { marginTop: -2 },
});
