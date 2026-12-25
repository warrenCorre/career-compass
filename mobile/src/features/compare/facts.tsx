import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Dial } from '@/components/dial';
import { Group, Row } from '@/components/list';
import { CourseLine } from '@/components/match';
import { Bar, Shapes } from '@/components/shapes';
import { Loading, Problem } from '@/components/state';
import { Text } from '@/components/text';
import { Jobs, Reasons } from '@/features/compare/lists';
import { ShortFacts } from '@/features/compare/short-facts';
import { useSide, type Side } from '@/features/compare/side';
import { MatchShape } from '@/features/results/shape';
import type { SavedCourse } from '@/lib/api';
import { LEVELS, showDay } from '@/lib/assessment';
import { courseName } from '@/lib/course-name';
import { useAssessment, useResults } from '@/lib/data';
import { openAssessment, openCourse } from '@/lib/links';
import { space } from '@/lib/theme';

/** Two or three courses, one fact at a time. What differs comes before what is the same. */
export function Facts({ chosen }: { chosen: SavedCourse[] }) {
  const codes = chosen.map((course) => course.code);
  // Hooks can't run in a loop, so with two courses the third one repeats the first.
  const sides = [useSide(codes[0]), useSide(codes[1]), useSide(codes[2] ?? codes[0])].slice(0, codes.length);
  const failed = sides.filter((side) => !side.data && side.error);
  const retry = () => failed.forEach((side) => side.retry());
  const courses: Side[] = sides.flatMap(({ data, fit, result }) => (data ? [{ ...data, fit, result }] : []));

  if (failed.length === sides.length) return <Loading error={failed[0].error} retry={retry} />;
  if (courses.length + failed.length < sides.length) return <FactsShape count={sides.length} />;
  const missing = chosen.filter(({ code }) => failed.some((side) => side.code === code));
  return (
    <>
      {failed.length > 0 && (
        <View style={styles.failed}>
          <Problem message={`Couldn't load ${missing.map(({ name }) => courseName(name).title).join(' and ')}.`} />
          <Button title="Try again" kind="outline" onPress={retry} />
        </View>
      )}
      <Fits courses={courses} />
      {courses.length > 1 && (
        <>
          <ShortFacts courses={courses} />
          <Reasons courses={courses} />
          <Jobs courses={courses} />
        </>
      )}
    </>
  );
}

/** The courses themselves, with how well each one fits. */
function Fits({ courses }: { courses: Side[] }) {
  const results = useResults().data;
  const { label } = useAssessment();
  const dials = courses.some(({ fit }) => fit);
  const detail = ({ fit, result }: Side) => {
    if (result && result.id !== results?.[0].id) return `From older answers, ${showDay(result.created_at)}`;
    if (results?.length && !fit && !result) return 'Your answers pointed to other fields.';
  };
  return (
    <View style={styles.fits}>
      <Group dials={dials}>
        {courses.map((course) => (
          <Row
            key={course.code}
            start={dials && (course.fit ? <Dial points={course.fit.level} /> : <View />)}
            label={[course.name, course.fit && LEVELS[course.fit.level], detail(course)].filter(Boolean).join('. ')}
            title={<CourseLine name={course.name} level={course.fit?.level} />}
            detail={detail(course)}
            onPress={() => openCourse(course.code)}
          />
        ))}
      </Group>
      {results?.length === 0 && (
        <View style={styles.failed}>
          <Text>Take the assessment to see how well they fit you.</Text>
          <Button title={label} onPress={() => openAssessment()} />
        </View>
      )}
    </View>
  );
}

export function FactsShape({ count }: { count: number }) {
  return (
    <Shapes style={styles.shape}>
      <View>
        {Array.from({ length: count }, (_, i) => (
          <MatchShape key={i} />
        ))}
      </View>
      <Bar width="60%" height={20} />
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={styles.line}>
          <Bar width="45%" height={16} />
          <Bar width="22%" height={16} />
        </View>
      ))}
    </Shapes>
  );
}

const styles = StyleSheet.create({
  // The rows start right under the green header.
  fits: { gap: space.m, marginTop: -space.s },
  failed: { gap: space.m },
  shape: { marginTop: -space.s },
  line: { flexDirection: 'row', justifyContent: 'space-between' },
});
