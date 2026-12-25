import { Group, Section } from '@/components/list';
import { Screen } from '@/components/screen';
import { RowShapes } from '@/components/shapes';
import { Loading, Stale } from '@/components/state';
import { Text } from '@/components/text';
import { ClosedProgram, closedOn, OpenProgram } from '@/features/plan/aid-program';
import { showDay } from '@/lib/assessment';
import { useAid } from '@/lib/data';

export default function Aid() {
  const { data, at, error, retry } = useAid();
  const open = data?.programs.filter((program) => !closedOn(program));
  const closed = data?.programs.filter(closedOn);
  return (
    <Screen
      title="Pay for college"
      head={
        <Text tone="white">A real government scholarship never asks you to pay to apply.</Text>
      }
    >
      {data ? (
        <>
          <Stale error={error} at={at} />
          <Group>{open?.map((program, i) => <OpenProgram key={program.id} program={program} first={i === 0} />)}</Group>
          {!!closed?.length && (
            <Section title="Closed for now">
              <Group>{closed.map((program) => <ClosedProgram key={program.id} program={program} />)}</Group>
            </Section>
          )}
          <Text kind="small" tone="muted">
            Last checked on {showDay(`${data.checked}T00:00`)}. Rules and dates change every year, so read
            the official page before you apply.
          </Text>
        </>
      ) : (
        <Loading error={error} retry={retry}>
          <RowShapes count={6} />
        </Loading>
      )}
    </Screen>
  );
}
