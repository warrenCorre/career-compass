import { router } from 'expo-router';
import { Linking } from 'react-native';

import { Group, Row, Section } from '@/components/list';
import { shortName } from '@/features/compare/names';
import type { CourseDetail } from '@/lib/api';
import { useCategories, useResults, useSaved } from '@/lib/data';
import { openField } from '@/lib/links';
import { notify } from '@/lib/notice';

const CHED_LIST = 'https://bpms.ched.gov.ph/priority-lists';

export function NextSteps({ code, field: fieldName }: CourseDetail) {
  const matches = useResults().data?.[0]?.matches ?? [];
  const saved = useSaved().data ?? [];
  const other = [...matches, ...saved].find((course) => course.code !== code);
  const field = useCategories().data?.find(({ name }) => name === fieldName);
  return (
    <Section title="Next steps">
      <Group>
        {other && (
          <Row
            icon="compare"
            title="Compare"
            detail={`With ${shortName(other.name)}`}
            onPress={() =>
              router.navigate({ pathname: '/compare', params: { codes: `${code},${other.code}` } })
            }
          />
        )}
        {field && (
          <Row
            icon={field.icon}
            title={`More in ${field.name}`}
            detail={`${field.courses.length} courses`}
            onPress={() => openField(field.id)}
          />
        )}
        <Row
          icon="school"
          title="Find a school"
          detail="Colleges in every region, with free ones marked"
          onPress={() => router.navigate('/schools')}
        />
        <Row
          icon="money"
          title="Pay for college"
          detail="Free tuition and scholarships"
          onPress={() => router.navigate('/aid')}
        />
        <Row
          icon="open"
          title="Schools with a high quality rating"
          detail="CHED's list, for its merit scholarship"
          onPress={() =>
            Linking.openURL(CHED_LIST).catch(() => notify(`Couldn't open ${CHED_LIST}`))
          }
        />
      </Group>
    </Section>
  );
}
