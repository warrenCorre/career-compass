import { router } from 'expo-router';

import { Group, Row, Section } from '@/components/list';
import { CourseLine } from '@/components/match';
import { useSaved } from '@/lib/data';
import { openCourse } from '@/lib/links';

/** The courses saved last. There is nothing here until one is saved. */
export function SavedCourses() {
  const { data } = useSaved();
  if (!data?.length) return null;
  return (
    <Section
      title="Saved courses"
      action={{
        title: 'See all',
        onPress: () => router.navigate({ pathname: '/courses', params: { view: 'saved' } }),
      }}
    >
      <Group>
        {data.slice(0, 3).map(({ code, name }) => (
          <Row key={code} label={name} title={<CourseLine name={name} />} onPress={() => openCourse(code)} />
        ))}
      </Group>
    </Section>
  );
}
