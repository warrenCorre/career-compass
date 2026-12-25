import { StyleSheet, View } from 'react-native';

import { Expandable } from '@/components/controls';
import { Group, Point, Section } from '@/components/list';
import { Text } from '@/components/text';
import type { CourseDetail } from '@/lib/api';
import { space } from '@/lib/theme';

/** The jobs, by name until one is opened. Only the guide is written simply enough to show at once. */
export function Jobs({ jobs, guide }: Pick<CourseDetail, 'jobs' | 'guide'>) {
  if (!jobs.length) return null;
  return (
    <Section title={`${jobs.length} jobs it can lead to`}>
      <Group>
        {jobs.map(({ code, title, description, tasks }) => {
          const simple = guide?.jobs.find((job) => job.code === code)?.text;
          return (
            <Expandable
              key={code}
              title={title}
              detail={(open) =>
                (simple || open) && (
                  <Text kind="small" tone="muted" numberOfLines={open ? undefined : 2}>
                    {simple ?? description}
                  </Text>
                )
              }
            >
              {tasks.length > 0 && (
                <View style={styles.tasks}>
                  <Text kind="strong">What they do</Text>
                  {tasks.map((task) => (
                    <Point key={task} text={task} />
                  ))}
                </View>
              )}
            </Expandable>
          );
        })}
      </Group>
    </Section>
  );
}

const styles = StyleSheet.create({
  tasks: { gap: space.s },
});
