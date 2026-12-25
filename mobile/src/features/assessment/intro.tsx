import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { Panel } from '@/components/list';
import { Screen } from '@/components/screen';
import { Text } from '@/components/text';
import { colors, space } from '@/lib/theme';

const POINTS = [
  {
    icon: 'history',
    title: 'About 50 short questions',
    text: 'Set aside around 8 minutes.',
  },
  {
    icon: 'check',
    title: 'No wrong answers',
    text: "Say what's true for you, not what others expect.",
  },
  {
    icon: 'bookmark',
    title: 'Stop any time',
    text: 'Your answers are kept on this phone, so you can carry on later.',
  },
];

type Props = { from?: string; onBack: () => void; onStart: () => void };

/** What a student should know before the first question. */
export function Intro({ from, onBack, onStart }: Props) {
  return (
    <Screen onBack={onBack} footer={<Button title="Start" onPress={onStart} />}>
      <View style={styles.top}>
        <Text kind="display">Find courses that fit you</Text>
        <Text tone="muted">
          Tell us what you enjoy and what you&apos;re good at. You&apos;ll see your best matches, and
          why they fit.
        </Text>
      </View>
      <Panel style={styles.points}>
        {POINTS.map(({ icon, title, text }) => (
          <View key={title} style={styles.point}>
            <Icon name={icon} size={24} color={colors.green} />
            <View style={styles.text}>
              <Text kind="strong">{title}</Text>
              <Text kind="small" tone="muted">
                {text}
              </Text>
            </View>
          </View>
        ))}
      </Panel>
      {from && (
        <Text kind="small" tone="muted">
          You started from {from}. The questions are about every field, so you can see how it
          compares.
        </Text>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { gap: space.s },
  points: { gap: space.l },
  point: { flexDirection: 'row', gap: space.m },
  text: { flex: 1, gap: 2 },
});
