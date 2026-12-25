import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button, LinkOut } from '@/components/button';
import { Expandable } from '@/components/controls';
import { Icon } from '@/components/icon';
import { Point } from '@/components/list';
import { Text } from '@/components/text';
import type { useAid } from '@/lib/data';
import { colors, space } from '@/lib/theme';

type Program = NonNullable<ReturnType<typeof useAid>['data']>['programs'][number];

/** A way to pay: what it gives and when to apply, and the rest when it is opened. */
export function AidProgram({ program }: { program: Program }) {
  return (
    <Expandable
      title={program.name}
      detail={() => (
        <>
          <Text kind="small" tone="muted">
            {program.provider}
          </Text>
          <Text style={styles.gives}>{program.gives}</Text>
          <View style={styles.when}>
            <Icon name="history" size={20} color={colors.green} />
            <Text kind="small" style={styles.grow}>
              {program.timing}
            </Text>
          </View>
        </>
      )}
    >
      <Text kind="strong">Who it&apos;s for</Text>
      <View style={styles.who}>
        {program.who.map((line) => (
          <Point key={line} text={line} />
        ))}
      </View>
      {program.note && <Text tone="muted">{program.note}</Text>}
      {program.id === 'free-tuition' && (
        <Button
          title="See state schools"
          kind="outline"
          onPress={() => router.navigate({ pathname: '/schools', params: { type: 'state' } })}
        />
      )}
      <LinkOut title="Open the official page" url={program.url} />
    </Expandable>
  );
}

const styles = StyleSheet.create({
  gives: { marginTop: space.xs },
  when: { flexDirection: 'row', gap: space.s, marginTop: space.xs },
  grow: { flex: 1 },
  who: { gap: space.s },
});
