import { useEffect } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Photo } from '@/components/photo';
import { Text } from '@/components/text';
import { Touch } from '@/components/touch';
import type { SecondPart } from '@/lib/assessment';
import { colors, radius, space } from '@/lib/theme';

type Props = { part: SecondPart; picks: string[]; onPick: (key: string) => void; from?: string };

/** Between the two parts: the fields that came out on top, or a choice when they tied. */
export function FieldsView({ part, picks, onPick, from }: Props) {
  const { choices, pick } = part;
  const sure = part.fields.filter((field) => !choices.some(({ key }) => key === field.key));
  const missing = from && ![...sure, ...choices].some(({ name }) => name === from);
  const tied = choices.length > 0;
  const title = !tied
    ? `You're drawn to ${sure.map(({ name }) => name).join(' and ')}`
    : pick === 1
      ? 'Which one interests you more?'
      : `Choose ${pick} fields`;
  useEffect(() => AccessibilityInfo.announceForAccessibility(title), [title]);

  return (
    <>
      <View style={styles.top}>
        <Text kind="title">{title}</Text>
        <Text tone="muted">
          {!tied
            ? `Next: ${part.questions.length} questions about what you'd enjoy there, and what you're good at.`
            : sure.length
              ? `You're drawn to ${sure[0].name}. These came next, and they tied.`
              : 'You liked these equally. The next questions are about the ones you choose.'}
        </Text>
      </View>
      <View accessibilityRole={tied && pick === 1 ? 'radiogroup' : undefined} style={styles.grid}>
        {tied
          ? choices.map(({ key, name }) => {
              const on = picks.includes(key);
              return (
                <Touch
                  key={key}
                  accessibilityRole={pick === 1 ? 'radio' : 'checkbox'}
                  accessibilityLabel={name}
                  aria-checked={on}
                  onPress={() => onPick(key)}
                  corners={radius.m}
                  outer={styles.half}
                  style={[styles.tile, on && styles.tileOn]}
                >
                  <Photo field={name} style={styles.photo} />
                  <View style={[styles.mark, on && styles.markOn]}>
                    {on && <Icon name="check" size={18} color={colors.white} />}
                  </View>
                  <Text kind="strong" style={styles.name}>
                    {name}
                  </Text>
                </Touch>
              );
            })
          : sure.map(({ key, name }) => (
              <View key={key} style={[styles.half, styles.plain]}>
                <Photo field={name} style={styles.photo} />
                <Text kind="strong" style={styles.name}>
                  {name}
                </Text>
              </View>
            ))}
      </View>
      {missing && (
        <Text kind="small" tone="muted">
          You started from {from}, but you said yes more to {tied ? 'these' : 'these two'}. You can
          still open its courses any time.
        </Text>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  top: { gap: space.s },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: space.m },
  half: { width: '48.4%', borderRadius: radius.m },
  tile: {
    flexGrow: 1,
    borderRadius: radius.m,
    borderWidth: 2,
    borderColor: colors.white,
    overflow: 'hidden',
    backgroundColor: colors.white,
  },
  tileOn: { borderColor: colors.green, backgroundColor: colors.greenSoft },
  plain: { overflow: 'hidden', backgroundColor: colors.white },
  photo: { width: '100%', height: 88 },
  mark: {
    position: 'absolute',
    top: space.s,
    right: space.s,
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    borderWidth: 2,
    borderColor: colors.outline,
    backgroundColor: colors.white,
  },
  markOn: { borderColor: colors.white, backgroundColor: colors.green },
  name: { padding: space.m },
});
