import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { Panel } from '@/components/list';
import { Text } from '@/components/text';
import { useAssessment } from '@/lib/data';
import { openAssessment } from '@/lib/links';
import { colors, space } from '@/lib/theme';

/** The way into the assessment, for a student without a result. */
export function StartPanel() {
  const { answered, label } = useAssessment();
  return (
    <Panel look="soft" style={styles.panel}>
      <View style={styles.words}>
        <Text kind="title">Find the course that fits you</Text>
        <Text>
          {answered
            ? 'Your answers are kept. Carry on any time.'
            : 'Say how much each sentence sounds like you. There are no wrong answers.'}
        </Text>
      </View>
      <View style={styles.time}>
        <Icon name={answered ? 'check' : 'history'} size={20} color={colors.green} />
        <Text kind="small" style={styles.grow}>
          {answered ? questionsAnswered(answered) : 'About 8 minutes, around 50 questions'}
        </Text>
      </View>
      <Button title={label} onPress={() => openAssessment()} />
    </Panel>
  );
}

export const questionsAnswered = (count: number) =>
  `${count} ${count === 1 ? 'question' : 'questions'} answered`;

const styles = StyleSheet.create({
  panel: { gap: space.l },
  words: { gap: space.s },
  time: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  grow: { flex: 1 },
});
