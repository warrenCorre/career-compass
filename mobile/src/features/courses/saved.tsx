import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Group, Row } from '@/components/list';
import { CourseLine, SaveButton } from '@/components/match';
import { RowShapes } from '@/components/shapes';
import { Empty, Loading, Stale } from '@/components/state';
import { Text } from '@/components/text';
import type { SavedCourse } from '@/lib/api';
import { courseName } from '@/lib/course-name';
import { useSaved } from '@/lib/data';
import { openCourse } from '@/lib/links';

export function Saved({ onBrowse }: { onBrowse: () => void }) {
  const { data, at, error, retry } = useSaved();
  if (!data) {
    return (
      <Loading error={error} retry={retry}>
        <RowShapes count={3} />
      </Loading>
    );
  }
  return (
    <>
      <Stale error={error} at={at} />
      <SavedList saved={data} onBrowse={onBrowse} />
    </>
  );
}

function SavedList({ saved, onBrowse }: { saved: SavedCourse[]; onBrowse: () => void }) {
  // A course that is taken off stays in its place until the student leaves, so that nothing moves
  // under their finger and a mistake is undone with one more tap.
  const [shown, setShown] = useState(saved);
  const added = saved.filter(({ code }) => !shown.some((course) => course.code === code));
  if (added.length) setShown([...added, ...shown]);

  if (!shown.length) {
    return (
      <Empty title="No saved courses yet" text="Tap the bookmark on a course you like, and find it here again.">
        <Button title="Browse courses" onPress={onBrowse} />
      </Empty>
    );
  }
  return (
    <>
      <Group>
        {shown.map((course) => {
          const on = saved.some(({ code }) => code === course.code);
          return (
            <Row
              key={course.code}
              label={on ? course.name : `${course.name}, taken off your list`}
              title={on ? <CourseLine name={course.name} /> : <TakenOff name={course.name} />}
              end={<SaveButton course={course} />}
              onPress={() => openCourse(course.code)}
            />
          );
        })}
      </Group>
      {saved.length > 1 && (
        <Button
          title="Compare"
          icon="compare"
          onPress={() =>
            router.navigate({
              pathname: '/compare',
              params: { codes: saved.map(({ code }) => code).join() },
            })
          }
        />
      )}
    </>
  );
}

/** As tall as `CourseLine`, so that the rows below don't move. */
function TakenOff({ name }: { name: string }) {
  return (
    <View style={styles.name}>
      <Text kind="strong" tone="muted">
        {courseName(name).title}
      </Text>
      <Text kind="small" tone="muted">
        Taken off your list
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  name: { gap: 1 },
});
