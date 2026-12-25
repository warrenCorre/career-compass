import { router } from 'expo-router';
import { useState } from 'react';

import { Button } from '@/components/button';
import { Group, Row } from '@/components/list';
import { CourseName, SaveButton } from '@/components/match';
import { Empty, Loading, Stale } from '@/components/state';
import { allCourses } from '@/features/courses/search';
import { RowShapes } from '@/features/courses/shapes';
import type { SavedCourse } from '@/lib/api';
import { useCategories, useSaved } from '@/lib/data';
import { openCourse } from '@/lib/links';

export function Saved({ onExplore }: { onExplore: () => void }) {
  const { data, at, error, retry } = useSaved();
  if (!data) {
    return (
      <Loading error={error} retry={retry}>
        <RowShapes rows={3} />
      </Loading>
    );
  }
  return (
    <>
      <Stale error={error} at={at} />
      <SavedList saved={data} onExplore={onExplore} />
    </>
  );
}

function SavedList({ saved, onExplore }: { saved: SavedCourse[]; onExplore: () => void }) {
  const fields = useCategories().data;
  // A course that is taken off stays in its place until the student leaves, so that nothing moves
  // under their finger and a mistake is undone with one more tap.
  const [shown, setShown] = useState(saved);
  const added = saved.filter(({ code }) => !shown.some((course) => course.code === code));
  if (added.length) setShown([...added, ...shown]);

  if (!shown.length) {
    return (
      <Empty
        icon="bookmark"
        title="No saved courses yet"
        text="Tap the bookmark on a course you like. It will be here when you want to compare, or show your family."
      >
        <Button title="Look at fields" onPress={onExplore} />
      </Empty>
    );
  }
  const listed = fields ? allCourses(fields) : [];
  return (
    <>
      <Group>
        {shown.map((course) => {
          const field = listed.find(({ code }) => code === course.code)?.field;
          return (
            <Row
              key={course.code}
              photo={field}
              label={course.name}
              title={<CourseName name={course.name} />}
              detail={field}
              end={<SaveButton course={course} />}
              onPress={() => openCourse(course.code)}
            />
          );
        })}
      </Group>
      {saved.length > 1 && (
        <Button
          title="Compare courses"
          kind="outline"
          icon="compare"
          onPress={() =>
            router.navigate({
              pathname: '/compare',
              params: {
                codes: saved
                  .slice(0, 3)
                  .map(({ code }) => code)
                  .join(),
              },
            })
          }
        />
      )}
    </>
  );
}
