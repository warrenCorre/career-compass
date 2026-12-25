import { router } from 'expo-router';

import { LinkOut } from '@/components/button';
import { Group, Row, Section } from '@/components/list';
import type { CourseDetail } from '@/lib/api';
import { courseName } from '@/lib/course-name';
import { useCategories, useResults, useSaved } from '@/lib/data';
import { openField } from '@/lib/links';

const CHED_LIST = 'https://bpms.ched.gov.ph/priority-lists';

/** Another course that means something to the student: a match, or else one they saved. */
function useOther(code: string) {
  const matches = useResults().data?.[0]?.matches ?? [];
  const saved = useSaved().data ?? [];
  const match = matches.find((course) => course.code !== code);
  if (match) {
    const best = match === matches[0];
    return { ...match, title: `Compare with my ${best ? 'best' : 'next'} match` };
  }
  const kept = saved.find((course) => course.code !== code);
  return kept && { ...kept, title: 'Compare with a saved course' };
}

export function NextSteps({ code, field: fieldName }: Pick<CourseDetail, 'code' | 'field'>) {
  const other = useOther(code);
  const field = useCategories().data?.find(({ name }) => name === fieldName);
  return (
    <Section title="Next steps">
      <Group>
        <Row
          icon="school"
          title="Find a school"
          detail="Pick a region. State schools come first."
          onPress={() => router.navigate('/schools')}
        />
        <Row
          icon="money"
          title="Pay for college"
          detail="Free tuition and scholarships"
          onPress={() => router.navigate('/aid')}
        />
        {other && (
          <Row
            icon="compare"
            title={other.title}
            detail={courseName(other.name).title}
            onPress={() =>
              router.navigate({ pathname: '/compare', params: { codes: `${code},${other.code}` } })
            }
          />
        )}
        {field && field.courses.length > 1 && (
          <Row
            icon="courses"
            title="Other courses in this field"
            detail={field.name}
            onPress={() => openField(field.id)}
          />
        )}
      </Group>
      <LinkOut title="CHED's list of schools with a high quality rating" url={CHED_LIST} />
    </Section>
  );
}
