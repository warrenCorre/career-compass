import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Group, Row, Section } from '@/components/list';
import { CourseName, Level } from '@/components/match';
import { Photo } from '@/components/photo';
import { Screen } from '@/components/screen';
import { Bar, Shapes } from '@/components/shapes';
import { Loading, Stale } from '@/components/state';
import { Text } from '@/components/text';
import { FitButton, FitNote, useNoResult } from '@/features/courses/fit';
import { RowShapes } from '@/features/courses/shapes';
import { useCategories, useResults } from '@/lib/data';
import { openCourse } from '@/lib/links';
import { radius, space } from '@/lib/theme';

/** The name on the page has scrolled away by then, and moves to the bar. */
const TITLE_AFTER = 220;

export default function FieldScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const categories = useCategories();
  const { data, at, error, retry } = categories;
  const results = useResults().data;
  const noResult = useNoResult();
  const field = data?.find((category) => String(category.id) === id);

  if (!field) {
    return (
      <Screen titleAfter={TITLE_AFTER}>
        <Loading error={data ? "We couldn't find that field." : error} retry={retry}>
          <Shapes>
            <Bar height={180} round={radius.m} />
            <Bar width="50%" height={26} />
            <Bar width="90%" />
          </Shapes>
          <RowShapes photos={false} />
        </Loading>
      </Screen>
    );
  }
  const result = results?.find(({ fields }) => fields.includes(field.name));
  return (
    <Screen
      title={field.name}
      titleAfter={TITLE_AFTER}
      refresh={categories}
      footer={noResult && <FitButton field={field.name} />}
    >
      <Stale error={error} at={at} />
      <View style={styles.intro}>
        <Photo field={field.name} style={styles.photo} />
        <Text kind="display">{field.name}</Text>
        <Text tone="muted">{field.description}</Text>
      </View>
      <Section title={`${field.courses.length} courses`}>
        <Group>
          {field.courses.map(({ code, name }) => {
            const match = result?.matches.find((course) => course.code === code);
            return (
              <Row
                key={code}
                label={name}
                title={<CourseName name={name} />}
                detail={
                  match && (
                    <View style={styles.level}>
                      <Level level={match.level} />
                    </View>
                  )
                }
                onPress={() => openCourse(code)}
              />
            );
          })}
        </Group>
      </Section>
      {(noResult || (results && !result)) && <FitNote field={field.name} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { gap: space.s },
  photo: { height: 180, marginBottom: space.s, borderRadius: radius.m },
  level: { marginTop: space.xs },
});
