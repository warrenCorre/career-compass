import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Group, Section } from '@/components/list';
import { MatchRow } from '@/components/match';
import { Screen } from '@/components/screen';
import { RowShapes } from '@/components/shapes';
import { Empty, Loading, Stale } from '@/components/state';
import { Text } from '@/components/text';
import { CourseRow } from '@/features/courses/course-row';
import { count, FieldPhoto } from '@/features/courses/field-strip';
import { courseName } from '@/lib/course-name';
import { useAssessment, useCategories, useResults } from '@/lib/data';
import { useSession } from '@/lib/hooks';
import { openAssessment } from '@/lib/links';
import { colors, edge, space } from '@/lib/theme';

const PHOTO = 200;

export default function FieldScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const categories = useCategories();
  const { data, at, error, retry } = categories;
  const signedIn = useSession().status === 'signedIn';
  const results = useResults().data;
  const { label } = useAssessment();
  const field = data?.find((category) => String(category.id) === id);

  if (!field) {
    return (
      <Screen>
        {data ? (
          <Empty title="We couldn't find that field" text="The link may be old, or typed wrong.">
            <Button
              title="Browse courses"
              onPress={() => router.replace(signedIn ? { pathname: '/courses', params: { view: 'fields' } } : '/explore')}
            />
          </Empty>
        ) : (
          <Loading error={error} retry={retry}>
            <View style={[styles.photo, styles.waiting]} />
            <RowShapes />
          </Loading>
        )}
      </Screen>
    );
  }

  // Course pages use the newest result about a field too, so they say the same.
  const result = results?.find(({ fields }) => fields.includes(field.name));
  const matches = result?.matches.filter(({ code }) => field.courses.some((course) => course.code === code)) ?? [];
  const others = field.courses
    .filter(({ code }) => !matches.some((match) => match.code === code))
    .sort((a, b) => courseName(a.name).title.localeCompare(courseName(b.name).title));
  const list = (
    <Group>
      {others.map((course) => (
        <CourseRow key={course.code} code={course.code} name={course.name} />
      ))}
    </Group>
  );

  return (
    <Screen
      title={count(field)}
      refresh={categories}
      footer={
        (!signedIn || results?.length === 0) && (
          <>
            <Text kind="small" center style={styles.why}>
              See which of these fit you.{!signedIn && ' An account is free.'}
            </Text>
            {signedIn ? (
              <Button title={label} onPress={() => openAssessment(field.name)} />
            ) : (
              <Button
                title="Create account"
                onPress={() => router.navigate({ pathname: '/signup', params: { field: field.name } })}
              />
            )}
          </>
        )
      }
    >
      <View style={styles.photo}>
        <FieldPhoto field={field} height={PHOTO} large />
      </View>
      <Stale error={error} at={at} />
      {matches.length > 0 ? (
        <>
          {/* The others can fit too. Their own pages say how well. */}
          <Section title={`In your top ${result?.matches.length}`}>
            <Group dials>
              {matches.map((match) => (
                <MatchRow key={match.code} match={match} />
              ))}
            </Group>
          </Section>
          {others.length > 0 && <Section title="Other courses">{list}</Section>}
        </>
      ) : (
        <View style={styles.list}>{list}</View>
      )}
      {results?.[0] && !result && (
        <View style={styles.way}>
          <Text>Your answers pointed to {results[0].fields.join(' and ')}, so there are no matches here.</Text>
          <Button title={label} kind="outline" onPress={() => openAssessment(field.name)} />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  // From side to side, right under the bar.
  photo: { marginTop: -space.l, marginHorizontal: -edge },
  waiting: { height: PHOTO, backgroundColor: colors.shape },
  list: { marginTop: -space.m },
  why: { marginBottom: space.xs },
  way: { gap: space.m },
});
