import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Link, LinkOut } from '@/components/button';
import { Expandable } from '@/components/controls';
import { Point } from '@/components/list';
import { Text } from '@/components/text';
import type { useAid } from '@/lib/data';
import { edge, fonts, space } from '@/lib/theme';

type Program = NonNullable<ReturnType<typeof useAid>['data']>['programs'][number];

/**
 * The day applications closed, when `timing` names one. The others follow the dates of the school,
 * so the app never says that a program is open.
 */
export const closedOn = ({ timing }: Pick<Program, 'timing'>) =>
  /\bclosed on (\w+ \d+, \d{4})/.exec(timing)?.[1];

/** A program that students get through their school, with all there is to know. */
export function OpenProgram({ program, first }: { program: Program; first: boolean }) {
  return (
    <View style={[styles.program, first && styles.first]}>
      <View>
        <Text kind="heading">{program.name}</Text>
        <Text kind="small" tone="muted">
          {program.provider}
        </Text>
      </View>
      <Text>{program.gives}</Text>
      <Rest program={program} />
    </View>
  );
}

/** Only its name and that it closed, until it is opened. */
export function ClosedProgram({ program }: { program: Program }) {
  return (
    <Expandable
      title={program.name}
      detail={() => (
        <Text kind="small" tone="muted">
          Closed on {closedOn(program)}
        </Text>
      )}
    >
      <Text>{program.gives}</Text>
      <Rest program={program} />
    </Expandable>
  );
}

function Rest({ program }: { program: Program }) {
  return (
    <>
      <View style={styles.part}>
        <Text style={styles.label}>Who can apply</Text>
        {program.who.map((line) => (
          <Point key={line} text={line} />
        ))}
      </View>
      <View style={styles.part}>
        <Text style={styles.label}>When</Text>
        <Text>{program.timing}</Text>
      </View>
      {program.note && <Text>{program.note}</Text>}
      <View style={styles.links}>
        {program.id === 'free-tuition' && (
          <View>
            <Link
              title="See state schools"
              onPress={() => router.navigate({ pathname: '/schools', params: { type: 'state' } })}
            />
          </View>
        )}
        <LinkOut title="Official page" url={program.url} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  program: { gap: space.m, paddingHorizontal: edge, paddingTop: space.l, paddingBottom: space.s },
  first: { paddingTop: 0 },
  part: { gap: space.xs },
  label: { fontFamily: fonts.semi },
  links: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space.xl },
});
