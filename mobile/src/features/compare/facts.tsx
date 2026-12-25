import type { PropsWithChildren, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Group, Panel, Section } from '@/components/list';
import { Level, ReasonLine } from '@/components/match';
import { Bar, Shapes } from '@/components/shapes';
import { Loading, Problem } from '@/components/state';
import { Peso, Text } from '@/components/text';
import { shortName } from '@/features/compare/names';
import type { CourseDetail, SavedCourse } from '@/lib/api';
import type { CourseMatch } from '@/lib/assessment';
import { useAssessment, useCourse, useFit, useResults } from '@/lib/data';
import { openAssessment } from '@/lib/links';
import { colors, radius, space } from '@/lib/theme';

function useSide(code: string) {
  const course = useCourse(code);
  return { ...course, code, fit: useFit(code, course.data?.field) };
}

/** The same facts of two or three courses, one topic at a time. */
export function Facts({ chosen }: { chosen: SavedCourse[] }) {
  const codes = chosen.map((course) => course.code);
  // Hooks can't run in a loop, so with two courses the third one repeats the first.
  const sides = [useSide(codes[0]), useSide(codes[1]), useSide(codes[2] ?? codes[0])].slice(
    0,
    codes.length,
  );
  const failed = sides.filter((side) => !side.data && side.error);
  const names = chosen
    .filter((course) => failed.some((side) => side.code === course.code))
    .map((course) => shortName(course.name));
  const retry = () => failed.forEach((side) => side.retry());
  const courses = sides.flatMap(({ data, fit }) => (data ? [{ ...data, fit }] : []));

  if (failed.length === sides.length) return <Loading error={failed[0].error} retry={retry} />;
  if (courses.length + failed.length < sides.length) return <FactsShape count={sides.length} />;
  return (
    <>
      {failed.length > 0 && (
        <Panel style={styles.failed}>
          <Problem message={`Couldn't load ${names.join(' and ')}.`} />
          <Button title="Try again" kind="outline" onPress={retry} />
        </Panel>
      )}
      <Fits courses={courses} />
      <Section title="Jobs it can lead to">
        <Group>
          {courses.map(({ code, name, jobs }) => (
            <Fact key={code} name={name}>
              <Text kind="small" tone="muted">
                {jobs.map((job) => job.title).join('\n')}
              </Text>
            </Fact>
          ))}
        </Group>
      </Section>
      <Section title="Average monthly pay">
        <Text kind="small" tone="muted">
          For everyone in the industry, new and experienced. It isn&apos;t a starting salary.
        </Text>
        <Group>
          {courses.map(({ code, name, pay }) => (
            <Fact
              key={code}
              name={name}
              value={
                pay && (
                  <Text kind="strong">
                    <Peso amount={pay.monthly} />
                  </Text>
                )
              }
            >
              <Text kind="small" tone="muted">
                {!pay
                  ? 'No number yet'
                  : pay.industry
                    ? `${pay.industry}, ${pay.year}`
                    : `All industries, ${pay.year}, because it leads to many of them`}
              </Text>
            </Fact>
          ))}
        </Group>
      </Section>
      <Section title="Board exam">
        <Group>
          {courses.map(({ code, name, exam }) => (
            <Fact key={code} name={name} value={<Text kind="strong">{exam ? 'Yes' : 'No'}</Text>}>
              {exam && (
                <Text kind="small" tone="muted">
                  The government&apos;s exam for {exam.name}, after you graduate.
                </Text>
              )}
            </Fact>
          ))}
        </Group>
      </Section>
      <Text kind="small" tone="muted">
        There is no winner here. Think about what matters to you, and talk it over with your family
        or your guidance counselor.
      </Text>
    </>
  );
}

function Fits({ courses }: { courses: (CourseDetail & { fit?: CourseMatch })[] }) {
  const results = useResults();
  const { label } = useAssessment();
  if (results.data?.length === 0) {
    return (
      <Section title="How it fits you">
        <Panel look="soft" style={styles.failed}>
          <Text>Take the assessment to see how well each course fits you, and why.</Text>
          <Button title={label} onPress={() => openAssessment()} />
        </Panel>
      </Section>
    );
  }
  const fields = results.data?.[0].fields;
  return (
    <Section title="How it fits you">
      {results.data && results.data.length > 1 && (
        <Text kind="small" tone="muted">
          From your latest result.
        </Text>
      )}
      <Group>
        {courses.map(({ code, name, field, fit }) => (
          <Fact key={code} name={name} value={fit && <Level level={fit.level} />}>
            {fit?.reasons.map((reason) => <ReasonLine key={reason.text} reason={reason} />)}
            {!fit?.reasons.length && (
              <Text kind="small" tone="muted">
                {fit
                  ? 'Nothing about it stood out in your answers.'
                  : fields && !fields.includes(field)
                    ? `Your latest assessment didn't cover ${field}.`
                    : "This part isn't loaded yet."}
              </Text>
            )}
          </Fact>
        ))}
      </Group>
    </Section>
  );
}

type FactProps = PropsWithChildren<{ name: string; value?: ReactNode }>;

/** One course in a topic: its name, a short answer at the end of the line, and the rest below. */
function Fact({ name, value, children }: FactProps) {
  return (
    <View style={styles.fact}>
      <View style={styles.line}>
        <Text kind="strong" accessibilityLabel={name} style={styles.grow}>
          {shortName(name)}
        </Text>
        <View style={styles.value}>{value}</View>
      </View>
      {children}
    </View>
  );
}

export function FactsShape({ count }: { count: number }) {
  return (
    <Shapes style={styles.shapes}>
      {[0, 1].map((topic) => (
        <View key={topic} style={styles.shape}>
          <Bar width="45%" height={20} />
          <View style={styles.block}>
            {Array.from({ length: count }, (_, i) => (
              <View key={i} style={styles.fact}>
                <Bar width="60%" height={18} />
                <Bar />
                <Bar width="75%" />
              </View>
            ))}
          </View>
        </View>
      ))}
    </Shapes>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  value: { flexShrink: 0 },
  failed: { gap: space.m },
  fact: { gap: space.s, padding: space.l },
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: space.m },
  shapes: { gap: space.xl },
  shape: { gap: space.m },
  block: { borderRadius: radius.m, backgroundColor: colors.white },
});
