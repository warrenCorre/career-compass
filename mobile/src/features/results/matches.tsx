import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Group } from '@/components/list';
import { MatchRow } from '@/components/match';
import { FieldBand } from '@/components/photo';
import { Stale } from '@/components/state';
import { Text } from '@/components/text';
import { Best } from '@/features/results/best';
import { byField } from '@/features/results/by-field';
import { Started } from '@/features/results/started';
import type { Assessment } from '@/lib/assessment';
import { useAssessment, type useResults } from '@/lib/data';
import { openAssessment } from '@/lib/links';
import { space } from '@/lib/theme';

type Props = {
  kept: ReturnType<typeof useResults>;
  result: Assessment;
  newest: boolean;
  /** The code of the course that made them take the assessment. */
  from?: string;
};

export function Matches({ kept, result, newest, from }: Props) {
  const { label } = useAssessment();
  const top = result.matches.slice(0, 3).map((match) => match.code);
  const compare = () => router.navigate({ pathname: '/compare', params: { codes: top.join() } });
  return (
    <>
      {/* No gaps in here, so that the first photo touches the green header or what is said before it. */}
      <View style={styles.list}>
        {(kept.error || !newest || result.close_call) && (
          <View style={styles.notes}>
            <Stale error={kept.error} at={kept.at} />
            {!newest && <Text>These are older answers. Course pages and Compare use your newest ones.</Text>}
            {result.close_call && <Text>These courses fit you about equally, so the order says little.</Text>}
          </View>
        )}
        {newest && from && <Started code={from} result={result} />}
        {byField(result.matches).map(({ field, courses }) => (
          <View key={field}>
            <FieldBand field={field} />
            <Group dials>
              {courses.map(({ match, rank }) =>
                rank === 1 ? (
                  <Best key={match.code} match={match} result={result} />
                ) : (
                  <MatchRow key={match.code} match={match} rank={rank} />
                ),
              )}
            </Group>
          </View>
        ))}
      </View>
      <View style={styles.next}>
        {top.length > 1 && <Button title={`Compare your top ${top.length}`} onPress={compare} />}
        <Button title={label} kind="link" onPress={() => openAssessment()} />
      </View>
      <Text kind="small" tone="muted">
        This is a guide, not a final answer. Talk it over with your family or your guidance counselor.
      </Text>
    </>
  );
}

const styles = StyleSheet.create({
  list: { marginTop: -space.l },
  notes: { gap: space.s, paddingVertical: space.m },
  next: { gap: space.xs },
});
