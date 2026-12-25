import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Group, Row, Section } from '@/components/list';
import { Screen } from '@/components/screen';
import { Bar, RowShapes } from '@/components/shapes';
import { Loading, Stale } from '@/components/state';
import { Answer } from '@/features/home/answer';
import { Fields } from '@/features/home/fields';
import { Matches } from '@/features/home/matches';
import { ProfileButton } from '@/features/home/profile-button';
import { SavedCourses } from '@/features/home/saved-courses';
import { Start } from '@/features/home/start';
import { useAssessment, useCategories, useMe, useResults, useSaved } from '@/lib/data';
import { useLate } from '@/lib/late';
import { colors, space } from '@/lib/theme';

export default function Home() {
  const me = useMe();
  const results = useResults();
  const saved = useSaved();
  const categories = useCategories();
  const { answered } = useAssessment();
  const [refreshing, setRefreshing] = useState(false);
  const parts = [me, results, saved, categories];
  const latest = results.data?.[0];
  const name = me.data?.first_name;

  async function refresh() {
    setRefreshing(true);
    await Promise.all(parts.map((part) => part.refresh()));
    setRefreshing(false);
  }

  let head;
  // Unfinished answers are on the phone, so they don't have to wait for the server.
  if (answered || (results.data && !latest)) head = <Start name={name} />;
  else if (latest) head = <Answer result={latest} name={name} />;
  else if (!results.error) head = <AnswerShape />;

  return (
    <Screen
      tab
      logo
      actions={<ProfileButton name={name} />}
      head={head}
      refresh={{ refreshing, refresh }}
    >
      {results.data ? (
        <>
          <Stale error={results.error} at={results.at} />
          {latest ? <Matches matches={latest.matches} others={!answered} /> : <Fields />}
        </>
      ) : (
        <Loading error={results.error} retry={() => parts.forEach((part) => part.retry())}>
          <RowShapes count={3} dials />
        </Loading>
      )}
      {(results.data || results.error) && (
        <>
          <SavedCourses />
          <Section title="Plan for college">
            <Group>
              <Row title="Find a school" onPress={() => router.navigate('/schools')} />
              <Row title="Pay for college" onPress={() => router.navigate('/aid')} />
            </Group>
          </Section>
        </>
      )}
    </Screen>
  );
}

/** About as high as the answer, so that the rows under it stay where they are. */
function AnswerShape() {
  const shown = useLate(300);
  return (
    <View style={styles.shape}>
      {shown && (
        <>
          <Bar width="45%" style={styles.bar} />
          <Bar width="70%" height={48} style={styles.bar} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  shape: { height: 320, gap: space.m, paddingTop: space.l },
  bar: { backgroundColor: colors.deep },
});
