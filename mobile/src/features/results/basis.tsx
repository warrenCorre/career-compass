import { StyleSheet, View } from 'react-native';

import { Link } from '@/components/button';
import { Option } from '@/components/controls';
import { Text } from '@/components/text';
import { dayLabels, type Assessment } from '@/lib/assessment';
import { goBack } from '@/lib/links';
import { openSheet } from '@/lib/sheet';
import { space } from '@/lib/theme';

type Props = { results: Assessment[]; shown: Assessment; onPick: (id: string) => void };

/** Which answers the result comes from, on green. With older results, it opens a list of them. */
export function Basis({ results, shown, onPick }: Props) {
  const days = dayLabels(results.map((result) => result.created_at));
  if (results.length === 1) {
    return (
      <View style={styles.line}>
        <Text tone="white" style={styles.day}>
          From your answers on {days[0]}.{!shown.close_call && ' 1 fits you best.'}
        </Text>
      </View>
    );
  }
  const choose = () =>
    openSheet({
      title: 'Your results',
      long: results.length > 5,
      content: results.map((result, i) => (
        <Option
          key={result.id}
          title={i === 0 ? `Newest, ${days[i]}` : days[i]}
          detail={result.fields.join(' and ')}
          on={result.id === shown.id}
          onPress={() => {
            onPick(result.id);
            goBack();
          }}
        />
      )),
    });
  return (
    <View style={styles.line}>
      <Text tone="white" style={styles.day}>
        Answers from {days[results.indexOf(shown)]}
      </Text>
      <Link title="Other results" dark onPress={choose} />
    </View>
  );
}

const styles = StyleSheet.create({
  line: { minHeight: 28, flexDirection: 'row', alignItems: 'center', gap: space.m },
  day: { flex: 1 },
});
