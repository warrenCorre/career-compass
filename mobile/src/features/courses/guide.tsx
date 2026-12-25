import { Expandable } from '@/components/controls';
import { Group, Panel, Point, Section } from '@/components/list';
import { Text } from '@/components/text';
import type { CourseDetail } from '@/lib/api';

/** What the course is like, once a person has checked and published its guide. */
export function Guide({ guide }: Pick<CourseDetail, 'guide'>) {
  if (!guide) return null;
  return (
    <Section title="What it is like">
      <Panel>
        <Text>{guide.summary}</Text>
      </Panel>
      <Group>
        <Expandable title="This could suit you if">
          {guide.good_fit.map((line) => (
            <Point key={line} text={line} />
          ))}
        </Expandable>
        <Expandable title="Think about">
          {guide.think_about.map((line) => (
            <Point key={line} text={line} />
          ))}
        </Expandable>
      </Group>
    </Section>
  );
}
