import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Sheet } from '@/components/controls';
import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { Touch } from '@/components/touch';
import { dayLabels, type Assessment } from '@/lib/assessment';
import { colors, radius, space } from '@/lib/theme';

type Props = { results: Assessment[]; shown: Assessment; onPick: (id: string) => void };

// Field names have commas and "&" in them, so each gets its own line.
const listed = (fields: string[]) => fields.join('\n');

/** Which answers the result comes from. With older results, it opens a list to choose from. */
export function Basis({ results, shown, onPick }: Props) {
  const [open, setOpen] = useState(false);
  const days = dayLabels(results.map((result) => result.created_at));
  const name = (i: number) => (i === 0 ? `Latest result, ${days[i]}` : days[i]);

  if (results.length === 1) {
    return (
      <View style={styles.text}>
        <Text kind="strong">{listed(shown.fields)}</Text>
        <Text kind="small" tone="muted">
          From your answers on {days[0]}
        </Text>
      </View>
    );
  }
  return (
    <View>
      <Touch
        accessibilityLabel={`${name(results.indexOf(shown))}. ${shown.fields.join(' and ')}. Change result`}
        onPress={() => setOpen(true)}
        corners={radius.s}
        style={styles.line}
        outer={styles.wide}
      >
        <View style={[styles.text, styles.grow]}>
          <Text kind="strong">{listed(shown.fields)}</Text>
          <Text kind="small" tone="muted">
            {name(results.indexOf(shown))}
          </Text>
        </View>
        <Icon name="down" size={24} color={colors.green} />
      </Touch>
      <Sheet title="Your results" visible={open} onClose={() => setOpen(false)}>
        {results.map((result, i) => {
          const on = result.id === shown.id;
          return (
            <Touch
              key={result.id}
              accessibilityRole="radio"
              aria-checked={on}
              onPress={() => {
                onPick(result.id);
                setOpen(false);
              }}
              style={styles.option}
            >
              <View style={[styles.text, styles.grow]}>
                <Text kind="strong" tone={on ? 'green' : 'ink'}>
                  {name(i)}
                </Text>
                <Text kind="small" tone="muted">
                  {listed(result.fields)}
                </Text>
              </View>
              {on && <Icon name="check" size={22} color={colors.green} />}
            </Touch>
          );
        })}
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  text: { gap: 2 },
  grow: { flex: 1 },
  wide: { marginHorizontal: -space.s, marginVertical: -space.s },
  line: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    padding: space.s,
  },
  option: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    paddingHorizontal: space.xl,
    paddingVertical: space.m,
  },
});
