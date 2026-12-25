import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Section } from '@/components/list';
import { Empty, Stale } from '@/components/state';
import { Text } from '@/components/text';
import { groupSkills, type Skill } from '@/lib/assessment';
import { useAssessment, type useResults } from '@/lib/data';
import { openAssessment } from '@/lib/links';
import { space } from '@/lib/theme';

type Props = { kept: ReturnType<typeof useResults>; skills: Skill[] };

export function Strengths({ kept, skills }: Props) {
  const { label } = useAssessment();
  const groups = groupSkills(skills);
  return (
    <>
      <Stale error={kept.error} at={kept.at} />
      {groups.length ? (
        <Text>What you said about yourself, not a test.</Text>
      ) : (
        <Empty
          title="Nothing stood out"
          text="You gave no skill a high answer, so there is nothing to list here."
        />
      )}
      {groups.map((group) => (
        <Section key={group.kind} title={group.title}>
          <View style={styles.list}>
            {group.skills.map((skill) => (
              <Text key={skill}>{skill[0].toUpperCase() + skill.slice(1)}</Text>
            ))}
          </View>
        </Section>
      ))}
      <Button title={label} kind="link" onPress={() => openAssessment()} />
    </>
  );
}

const styles = StyleSheet.create({ list: { gap: space.s } });
