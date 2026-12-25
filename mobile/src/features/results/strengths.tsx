import { StyleSheet, View } from 'react-native';

import { Panel } from '@/components/list';
import { Text } from '@/components/text';
import { groupSkills, type Skill } from '@/lib/assessment';
import { colors, fonts, radius, space } from '@/lib/theme';

export function Strengths({ skills }: { skills: Skill[] }) {
  const groups = groupSkills(skills);
  if (groups.length === 0) {
    return (
      <Panel style={styles.panel}>
        <Text kind="heading">Nothing stood out yet</Text>
        <Text tone="muted">
          Your answers were in the middle or lower for every skill. If some sound more like you than
          others, use more of the scale next time.
        </Text>
      </Panel>
    );
  }
  return (
    <>
      <Text kind="small" tone="muted">
        This is what you said about yourself. It isn&apos;t a test of your skills.
      </Text>
      {groups.map((group) => (
        <Panel key={group.kind} style={styles.panel}>
          <View>
            <Text kind="heading">{group.title}</Text>
            <Text kind="small" tone="muted">
              {group.detail}
            </Text>
          </View>
          <View style={styles.skills}>
            {group.skills.map((label) => (
              <Text key={label} kind="small" style={styles.skill}>
                {label[0].toUpperCase() + label.slice(1)}
              </Text>
            ))}
          </View>
        </Panel>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  panel: { gap: space.m },
  skills: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  skill: {
    paddingHorizontal: space.m,
    paddingVertical: space.s,
    borderRadius: radius.s,
    overflow: 'hidden',
    fontFamily: fonts.bold,
    backgroundColor: colors.greenSoft,
  },
});
