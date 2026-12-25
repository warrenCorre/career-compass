import { StyleSheet } from 'react-native';

import { Group, Panel } from '@/components/list';
import { Screen } from '@/components/screen';
import { Bar, Shapes } from '@/components/shapes';
import { Loading, Stale } from '@/components/state';
import { Text } from '@/components/text';
import { AidProgram } from '@/features/plan/aid-program';
import { ListShape } from '@/features/plan/list-shape';
import { showDay } from '@/lib/assessment';
import { useAid } from '@/lib/data';
import { radius, space } from '@/lib/theme';

export default function Aid() {
  const { data, at, error, retry } = useAid();
  return (
    <Screen title="Pay for college">
      {data ? (
        <>
          <Stale error={error} at={at} />
          <Panel look="soft" style={styles.note}>
            <Text kind="strong">A real government scholarship never asks you to pay to apply.</Text>
            <Text kind="small" tone="muted">
              Last checked on {showDay(`${data.checked}T00:00`)}. Rules and dates change every year, so
              read the official page before you apply.
            </Text>
          </Panel>
          <Group>
            {data.programs.map((program) => (
              <AidProgram key={program.id} program={program} />
            ))}
          </Group>
        </>
      ) : (
        <Loading error={error} retry={retry}>
          <Shapes style={styles.shapes}>
            <Bar height={116} round={radius.m} />
            <ListShape rows={5} lines={4} />
          </Shapes>
        </Loading>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  note: { gap: space.xs },
  shapes: { gap: space.xl },
});
