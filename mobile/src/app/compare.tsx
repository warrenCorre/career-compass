import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Button } from '@/components/button';
import { Sheet } from '@/components/controls';
import { Group, Row, Section } from '@/components/list';
import { CourseName } from '@/components/match';
import { Screen } from '@/components/screen';
import { Empty, Loading } from '@/components/state';
import { Facts, FactsShape } from '@/features/compare/facts';
import { MOST, Picker } from '@/features/compare/picker';
import { useAssessment, useCategories, useResults, useSaved } from '@/lib/data';
import { openAssessment, openCourse } from '@/lib/links';

export default function Compare() {
  const params = useLocalSearchParams<{ codes?: string }>();
  const results = useResults();
  const saved = useSaved();
  const fields = useCategories();
  const { label } = useAssessment();
  const [chosen, setChosen] = useState<string[]>();
  const [choosing, setChoosing] = useState(false);

  const known = (fields.data ?? []).flatMap((field) =>
    field.courses.map((course) => ({ ...course, field: field.name })),
  );
  const matches = results.data?.[0]?.matches ?? [];
  const isMatch = (code: string) => matches.some((match) => match.code === code);
  const marked = (saved.data ?? []).filter((course) => !isMatch(course.code));
  const asked = (params.codes ?? '').split(',').filter((code) => known.some((c) => c.code === code));
  const codes =
    chosen ??
    (asked.length ? [...new Set(asked)] : [...matches, ...marked].map((c) => c.code)).slice(0, MOST);
  const courses = codes.flatMap((code) => known.find((course) => course.code === code) ?? []);
  const others = known.filter(
    ({ code }) => asked.includes(code) && !isMatch(code) && !marked.some((c) => c.code === code),
  );
  const choices = [
    { title: 'You started with', courses: others },
    { title: 'Your matches', courses: matches },
    { title: 'Saved courses', courses: marked },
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
          <FactsShape count={2} />
        </Loading>
      </Screen>
    );
  }

  return (
    <Screen title="Compare">
      {count < 2 ? (
        <Empty
          icon="compare"
          title={count ? 'You need one more course' : 'Nothing to compare yet'}
          text="Save the courses you like, or take the assessment to get matches. Then compare them here."
        >
          <Button title={label} onPress={() => openAssessment()} />
          <Button title="Look at courses" kind="outline" onPress={() => router.navigate('/courses')} />
        </Empty>
      ) : courses.length < 2 ? (
        <Empty icon="compare" title="Choose 2 or 3 courses" text="Then see their facts one under the other.">
          <Button title="Choose courses" onPress={() => setChoosing(true)} />
        </Empty>
      ) : (
        <>
          <Section title="Your courses" action={{ title: 'Change', onPress: () => setChoosing(true) }}>
            <Group>
              {courses.map(({ code, name, field }) => (
                <Row
                  key={code}
                  photo={field}
                  label={name}
                  title={<CourseName name={name} />}
                  onPress={() => openCourse(code)}
                />
              ))}
            </Group>
          </Section>
          <Facts chosen={courses} />
        </>
      )}
      <Sheet title="Choose courses" visible={choosing} onClose={() => setChoosing(false)}>
        <Picker choices={choices} codes={codes} onChange={setChosen} onDone={() => setChoosing(false)} />
      </Sheet>
    </Screen>
  );
}
