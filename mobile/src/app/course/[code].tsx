import { router, useLocalSearchParams } from 'expo-router';
import type { PropsWithChildren } from 'react';
import { Share, StyleSheet, View } from 'react-native';

import { Button, IconButton } from '@/components/button';
import { Screen } from '@/components/screen';
import { Bar, Shapes } from '@/components/shapes';
import { Empty, Loading, Stale } from '@/components/state';
import { Cover } from '@/features/courses/cover';
import { BoardExam, Pay } from '@/features/courses/facts';
import { HowItFits, JoinButton } from '@/features/courses/fit';
import { Guide } from '@/features/courses/guide';
import { Jobs } from '@/features/courses/jobs';
import { NextSteps } from '@/features/courses/next-steps';
import { allCourses } from '@/features/courses/search';
import { shareCourse } from '@/features/courses/share';
import { Sources } from '@/features/courses/sources';
import type { SavedCourse } from '@/lib/api';
import { toggleSaved, useCategories, useCourse, useSaved } from '@/lib/data';
import { useSession } from '@/lib/hooks';
import { notify } from '@/lib/notice';
import { colors, edge, space } from '@/lib/theme';

export default function CourseScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const signedIn = useSession().status === 'signedIn';
  const kept = useCourse(code);
  const { data: course, at, error, retry } = kept;
  const fields = useCategories().data;
  // The list of fields is on the phone already, so the name shows before the rest is there.
  const known = course ?? allCourses(fields ?? []).find((listed) => listed.code === code);

  if (error && fields && !known) return <NoCourse signedIn={signedIn} />;

  const share = () =>
    course &&
    Share.share({ message: shareCourse(course) }).catch(() => notify("Couldn't open sharing."));

  return (
    <Screen
      refresh={kept}
      actions={course && <IconButton icon="share" label="Share this course" dark onPress={share} />}
      footer={
        known?.field &&
        (signedIn ? (
          <SaveCourse course={known} />
        ) : (
          <JoinButton field={known.field} course={code} />
        ))
      }
    >
      {known?.field && <Cover name={known.name} field={known.field} />}
      <Stale error={error} at={at} />
      {known?.field && <HowItFits field={known.field} course={code} />}
      {course ? (
        <>
          {course.guide && (
            <Part>
              <Guide guide={course.guide} />
            </Part>
          )}
          {course.jobs.length > 0 && (
            <Part>
              <Jobs jobs={course.jobs} guide={course.guide} />
            </Part>
          )}
          <Part>
            <BoardExam exam={course.exam} />
          </Part>
          {course.pay && (
            <Part>
              <Pay pay={course.pay} source={course.sources[1]} />
            </Part>
          )}
          <Part>
            <NextSteps {...course} />
          </Part>
          <Part>
            <Sources {...course} />
          </Part>
        </>
      ) : (
        <Loading error={error} retry={retry}>
          <Shapes>
            <Bar width="55%" height={22} />
            {(['90%', '75%', '85%'] as const).map((width) => (
              <View key={width} style={styles.job}>
                <Bar width="45%" height={16} />
                <Bar width={width} />
              </View>
            ))}
          </Shapes>
        </Loading>
      )}
    </Screen>
  );
}

/** One question a student has, with a line above it. */
const Part = ({ children }: PropsWithChildren) => <View style={styles.part}>{children}</View>;

function SaveCourse({ course: { code, name } }: { course: SavedCourse }) {
  const { data } = useSaved();
  const saved = data?.some((course) => course.code === code);
  return (
    <Button
      title={saved ? 'Saved' : 'Save this course'}
      icon={saved ? 'saved' : 'bookmark'}
      kind={saved ? 'outline' : 'primary'}
      disabled={!data}
      onPress={() => toggleSaved({ code, name })}
    />
  );
}

function NoCourse({ signedIn }: { signedIn: boolean }) {
  return (
    <Screen>
      <Empty title="We don't have this course" text="The link may be old or have a mistake in it.">
        <Button
          title="Browse courses"
          onPress={() => router.navigate(signedIn ? '/courses' : '/explore')}
        />
      </Empty>
    </Screen>
  );
}

const styles = StyleSheet.create({
  part: {
    marginRight: -edge,
    paddingRight: edge,
    paddingTop: space.l,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  job: { gap: space.s, paddingVertical: space.s },
});
