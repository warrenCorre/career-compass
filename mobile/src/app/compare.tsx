import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Link } from '@/components/button';
import { Screen } from '@/components/screen';
import { Empty, Loading } from '@/components/state';
import { Facts, FactsShape } from '@/features/compare/facts';
import { MOST, Picker } from '@/features/compare/picker';
import { useAssessment, useCategories, useResults, useSaved } from '@/lib/data';
import { openAssessment } from '@/lib/links';
import { openSheet } from '@/lib/sheet';
import { space } from '@/lib/theme';

export default function Compare() {
  const { codes = '' } = useLocalSearchParams<{ codes?: string }>();
  // Other courses to compare are a new start.
  return <Compared key={codes} start={codes.split(',')} />;
}

function Compared({ start }: { start: string[] }) {
  const results = useResults();
  const saved = useSaved();
  const fields = useCategories();
  const { label } = useAssessment();
  const [chosen, setChosen] = useState<string[]>();

  const known = (fields.data ?? []).flatMap((field) => field.courses);
  const matches = results.data?.[0]?.matches ?? [];
  const isMatch = (code: string) => matches.some((match) => match.code === code);
  const marked = (saved.data ?? []).filter((course) => !isMatch(course.code));
  const asked = start.filter((code) => known.some((course) => course.code === code));
  const codes =
    chosen ??
    (asked.length ? [...new Set(asked)] : [...matches, ...marked].map((c) => c.code)).slice(0, MOST);
  const courses = codes.flatMap((code) => known.find((course) => course.code === code) ?? []);
  const others = known.filter(
    ({ code }) => asked.includes(code) && !isMatch(code) && !marked.some((c) => c.code === code),
  );
  const choices = [
    { title: 'Your matches', courses: matches },
    { title: 'Saved courses', courses: marked },
    { title: 'Other courses', courses: others },
  ].filter((group) => group.courses.length);
  const count = choices.reduce((sum, group) => sum + group.courses.length, 0);

  const missing = [fields, results, saved].filter((kept) => !kept.data);
  const problem = missing.find((kept) => kept.error)?.error;
  const loading = missing.some((kept) => !kept.error);
  // Without the results or the saved courses, there can still be enough to compare.
  if (loading || !fields.data || (problem && count < 2)) {
    return (
      <Screen title="Compare">
        <Loading
          error={loading ? undefined : problem}
          retry={() => missing.forEach((kept) => kept.retry())}
        >
          <FactsShape count={Math.min(Math.max(start.length, 2), MOST)} />
        </Loading>
      </Screen>
    );
  }

  const choose = () =>
    openSheet({
      title: 'Choose courses',
      long: true,
      content: <Picker choices={choices} start={courses.map(({ code }) => code)} onChange={setChosen} />,
    });

  if (count < 2) {
    return (
      <Screen title="Compare">
        <Empty
          title={count ? 'You need one more course' : 'Nothing to compare yet'}
          text="Save the courses you like, or take the assessment to get matches."
        >
          <Button title={label} onPress={() => openAssessment()} />
          <Button title="Browse courses" kind="outline" onPress={() => router.navigate('/courses')} />
        </Empty>
      </Screen>
    );
  }
  if (courses.length < 2) {
    return (
      <Screen title="Compare">
        <Empty title="Choose 2 or 3 courses">
          <Button title="Choose courses" onPress={choose} />
        </Empty>
      </Screen>
    );
  }
  return (
    <Screen
      title="Compare"
      actions={
        <View style={styles.change}>
          <Link title="Change" label="Change the courses" dark onPress={choose} />
        </View>
      }
    >
      <Facts chosen={courses} />
    </Screen>
  );
}

const styles = StyleSheet.create({ change: { paddingRight: space.l } });
