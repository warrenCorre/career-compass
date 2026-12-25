import { router } from 'expo-router';
import { StyleSheet } from 'react-native';

import { Button } from '@/components/button';
import { Group, Panel, Section } from '@/components/list';
import { BestMatch, MatchRow } from '@/components/match';
import { Text } from '@/components/text';
import type { Assessment } from '@/lib/assessment';
import { space } from '@/lib/theme';

export function Matches({ result }: { result: Assessment }) {
  const [best, ...others] = result.matches;
  if (!best) return null;
  const top = result.matches.slice(0, 3).map((match) => match.code);
  return (
    <>
      {result.close_call && (
        <Panel look="gold" style={styles.note}>
          <Text kind="strong">These are almost tied</Text>
          <Text kind="small">
            Your answers were very alike, so the order says little. If you take it again, use more of
            the scale for a clearer result.
          </Text>
        </Panel>
      )}
      <Section title="Your best match">
        <BestMatch match={best} reasons={best.reasons.length} />
      </Section>
      {others.length > 0 && (
        <Section title="Other matches">
          <Group>
            {others.map((match) => (
              <MatchRow key={match.code} match={match} />
            ))}
          </Group>
          <Button
            title={`Compare the top ${top.length}`}
            icon="compare"
            onPress={() => router.navigate({ pathname: '/compare', params: { codes: top.join(',') } })}
          />
        </Section>
      )}
      <Text kind="small" tone="muted">
        This is a guide, not a final answer. Talk it over with your family or your guidance counselor.
      </Text>
    </>
  );
}

const styles = StyleSheet.create({ note: { gap: space.xs } });
