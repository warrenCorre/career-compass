import { router } from 'expo-router';

import { Group, Row, Section } from '@/components/list';
import { CourseName } from '@/components/match';
import { Loading } from '@/components/state';
import { useCategories, useSaved } from '@/lib/data';
import { openCourse } from '@/lib/links';

/** The courses saved last. There is nothing to see here until one is saved. */
export function SavedCourses() {
  const { data, error, retry } = useSaved();
  const fields = useCategories().data;
  if (!data ? !error : !data.length) return null;
  return (
    <Section
      title="Saved courses"
      action={
        data && {
          title: 'See all',
          onPress: () => router.navigate({ pathname: '/courses', params: { view: 'saved' } }),
        }
      }
    >
      {data ? (
        <Group>
          {data.slice(0, 3).map(({ code, name }) => (
            <Row
              key={code}
              photo={fields?.find((field) => field.courses.some((c) => c.code === code))?.name}
              label={name}
              title={<CourseName name={name} />}
              onPress={() => openCourse(code)}
            />
          ))}
        </Group>
      ) : (
        <Loading error={error} retry={retry} />
      )}
    </Section>
  );
}
