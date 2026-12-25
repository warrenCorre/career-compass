import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Panel } from '@/components/list';
import { Text } from '@/components/text';
import { questionsAnswered } from '@/features/home/start-panel';
import { useAssessment } from '@/lib/data';
import { openAssessment } from '@/lib/links';
import { colors, space } from '@/lib/theme';

/** Back to an assessment that was left unfinished, for a student who already has results. */
export function Continue() {
  const { answered, label } = useAssessment();
  if (!answered) return null;
  return (
    <Panel
      look="soft"
      label={`${label}. ${questionsAnswered(answered)}.`}
      onPress={() => openAssessment()}
      style={styles.panel}
    >
      <Icon name="compass" size={24} color={colors.green} />
      <View style={styles.words}>
        <Text kind="strong">{label}</Text>
        <Text kind="small" tone="muted">
          {questionsAnswered(answered)}
        </Text>
      </View>
      <Icon name="chevron" size={22} color={colors.green} />
    </Panel>
  );
}

const styles = StyleSheet.create({
  panel: { flexDirection: 'row', alignItems: 'center', gap: space.m, paddingVertical: space.m },
  words: { flex: 1, gap: 2 },
});
