import { StyleSheet, View } from 'react-native';

import { Expandable } from '@/components/controls';
import { Group, Section } from '@/components/list';
import { Text } from '@/components/text';
import type { CourseDetail } from '@/lib/api';
import { fonts, space } from '@/lib/theme';

/** The first sentence says what the job is. The rest adds exceptions and other names. */
const firstSentence = (text: string) => text.split(/(?<=\.)\s+(?=[A-Z])/)[0];

/** The jobs, each with one line about it. A checked guide has a simpler one than O*NET. */
export function Jobs({ jobs, guide }: Pick<CourseDetail, 'jobs' | 'guide'>) {
  return (
    <Section title="Jobs it can lead to">
      <Group>
        {jobs.map(({ code, title, description, tasks }) => {
          const line =
            guide?.jobs.find((job) => job.code === code)?.text ?? firstSentence(description);
          return (
            <Expandable
              key={code}
              title={title}
              detail={(open) => <Text numberOfLines={open ? undefined : 3}>{line}</Text>}
            >
              {tasks.length > 0 && (
                <View style={styles.tasks}>
                  <Text kind="small" style={styles.label}>
                    What they do
                  </Text>
                  {tasks.map((task) => (
                    <Text key={task} kind="small" tone="muted">
                      {task}
                    </Text>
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
  label: { fontFamily: fonts.bold },
});
