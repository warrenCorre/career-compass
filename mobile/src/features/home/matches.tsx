import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Group, Row, Section } from '@/components/list';
import { MatchRow } from '@/components/match';
import type { CourseMatch } from '@/lib/assessment';

type Props = {
  matches: CourseMatch[];
  /** The best match is in the header already. */
  others: boolean;
};

export function Matches({ matches, others }: Props) {
  const shown = others ? matches.slice(1, 4) : matches.slice(0, 3);
  const top = matches.slice(0, 3).map((match) => match.code);
  if (!shown.length) return null;
  return (
    <Section
      title={others ? 'Other matches' : 'Your matches'}
      action={{ title: 'See all', onPress: () => router.navigate('/results') }}
    >
      <Group dials>
        {shown.map((match) => (
          <MatchRow key={match.code} match={match} />
        ))}
        {top.length > 1 && (
          <Row
            start={
              <View style={styles.compare}>
                <Icon name="compare" />
              </View>
            }
            title={`Compare your top ${top.length}`}
            onPress={() => router.navigate({ pathname: '/compare', params: { codes: top.join(',') } })}
          />
        )}
      </Group>
    </Section>
  );
}

const styles = StyleSheet.create({
  compare: { paddingLeft: 14 },
});
