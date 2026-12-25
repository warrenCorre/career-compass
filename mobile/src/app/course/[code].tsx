import { useLocalSearchParams } from 'expo-router';
import { Share, StyleSheet, View } from 'react-native';

import { IconButton } from '@/components/button';
import { CourseName, SaveButton } from '@/components/match';
import { Photo } from '@/components/photo';
import { Screen } from '@/components/screen';
import { Bar, CardShape, Shapes } from '@/components/shapes';
import { Loading, Stale } from '@/components/state';
import { Text } from '@/components/text';
import { shortName } from '@/features/compare/names';
import { CourseFacts } from '@/features/courses/facts';
import { FitButton, HowItFits, useNoResult } from '@/features/courses/fit';
import { Guide } from '@/features/courses/guide';
import { Jobs } from '@/features/courses/jobs';
import { NextSteps } from '@/features/courses/next-steps';
import { allCourses, knownCode } from '@/features/courses/search';
import { shareCourse } from '@/features/courses/share';
import type { CourseDetail, SavedCourse } from '@/lib/api';
import { useCategories, useCourse } from '@/lib/data';
import { notify } from '@/lib/notice';
import { radius, space } from '@/lib/theme';

/** Short enough for the bar, where the end of a long name with a major would be cut off. */
const barTitle = ({ name }: SavedCourse) =>
  name.includes(' major in ')
    ? `Major in ${name.split(' major in ')[1]}`
    : shortName(name).replace('Bachelor of ', '');

export default function CourseScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const kept = useCourse(code);
  const { data: course, at, error, retry } = kept;
  const fields = useCategories().data;
  const noResult = useNoResult();
  // The list of fields is on the phone already, so the name shows before the rest is there.
  const known = course ?? allCourses(fields ?? []).find((listed) => listed.code === code);

  const share = () =>
    course &&
    Share.share({ message: shareCourse(course) }).catch(() => notify("Couldn't open sharing."));

  return (
    <Screen
      title={known && barTitle(known)}
      titleAfter={200}
      refresh={kept}
      actions={
        course && (
          <>
            <IconButton icon="share" label="Share this course" onPress={share} />
            <SaveButton course={course} />
          </>
        )
      }
      footer={course && noResult && <FitButton field={course.field} course={code} />}
    >
      <Stale error={error} at={at} />
      {known?.field && (
        <View style={styles.intro}>
          <Photo field={known.field} style={styles.photo} />
          <CourseName name={known.name} size="title" />
          <Text tone="muted">
            {[knownCode(known.code), known.field].filter(Boolean).join(' · ')}
          </Text>
        </View>
      )}
      {course ? (
        <>
          <CourseFacts {...course} />
          <HowItFits field={course.field} course={code} />
          <Guide guide={course.guide} />
          <Jobs jobs={course.jobs} guide={course.guide} />
          <NextSteps {...course} />
          <Sources {...course} />
        </>
      ) : (
        <Loading error={error} retry={retry}>
          <Shapes>
            {!known && <Bar height={140} round={radius.m} />}
            {!known && <Bar width="70%" height={26} />}
            <CardShape lines={5} />
            <CardShape />
          </Shapes>
        </Loading>
      )}
    </Screen>
  );
}

function Sources({ jobs, pay, sources: [jobSource, paySource] }: CourseDetail) {
  return (
    <View style={styles.sources}>
      {jobs.length > 0 && (
        <Text kind="small" tone="muted">
          Jobs: {jobSource.name}, {jobSource.publisher}, CC BY 4.0, shortened. They describe work in
          the United States, so some details are different here.
        </Text>
      )}
      {pay && (
        <Text kind="small" tone="muted">
          Pay: {paySource.name}, {paySource.publisher}.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  intro: { gap: space.xs },
  photo: { height: 140, marginBottom: space.m, borderRadius: radius.m },
  sources: { gap: space.s },
});
