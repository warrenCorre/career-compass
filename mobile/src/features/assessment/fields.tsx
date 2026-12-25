import { useEffect } from 'react';
import { AccessibilityInfo, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { Touch } from '@/components/touch';
import { sizesFor } from '@/features/assessment/geometry';
import { Page } from '@/features/assessment/page';
import { usePhone } from '@/features/assessment/use-phone';
import type { SecondPart } from '@/lib/assessment';
import { colors, edge, space } from '@/lib/theme';

type NextProps = {
  part: SecondPart;
  /** The field that a guest came from. */
  from?: string;
  busy: boolean;
  error?: string;
  onContinue: () => void;
};

/** Between the two parts, when it is clear which fields lead. */
export function NextFields({ part, from, busy, error, onContinue }: NextProps) {
  const names = part.fields.map(({ name }) => name);
  return (
    <Page
      title={`Next: ${names.join(' and ').replaceAll('& ', '&\u00a0')}`}
      action={<Button title="Continue" kind="white" busy={busy} onPress={onContinue} />}
    >
      <Text tone="white">
        You said yes most to these two fields. The next {part.questions.length} questions are about
        them.
      </Text>
      {from && !names.includes(from) && <Text tone="white">{cameFrom(from)}</Text>}
      {error && (
        <Text tone="white" accessibilityRole="alert">
          {error}
        </Text>
      )}
    </Page>
  );
}

const cameFrom = (field: string) =>
  `You came from ${field}, but you said yes more to these. You can still open its courses any time.`;

type ChooseProps = NextProps & { picks: string[]; onPick: (key: string) => void };

/** Between the two parts, when fields tie and the student has the last word. */
export function ChooseFields({ part, picks, onPick, from, busy, error, onContinue }: ChooseProps) {
  const { bottom } = useSafeAreaInsets();
  const { row } = sizesFor(usePhone());
  const { choices, pick } = part;
  const one = pick === 1;
  const sure = part.fields.find(({ key }) => !choices.some((choice) => choice.key === key));
  const title = one ? 'Choose 1 field' : `Choose ${pick} fields`;
  useEffect(() => AccessibilityInfo.announceForAccessibility(title), [title]);

  return (
    <View style={styles.fill}>
      <ScrollView overScrollMode="never" bounces={false}>
        <View style={styles.head}>
          <Text kind={row < 66 ? 'title' : 'display'} tone="white">
            {title}
          </Text>
          <Text tone="white">
            {sure
              ? `${sure.name} came first, and these tied for second.`
              : 'You liked these equally, so you decide.'}
          </Text>
        </View>
        <View accessibilityRole={one ? 'radiogroup' : undefined}>
          {choices.map(({ key, name }, i) => {
            const on = picks.includes(key);
            return (
              <Touch
                key={key}
                accessibilityRole={one ? 'radio' : 'checkbox'}
                accessibilityLabel={name}
                aria-checked={on}
                onPress={() => onPick(key)}
                style={[styles.field, { minHeight: Math.max(48, row - 16) }, on && styles.on]}
              >
                <View style={[styles.box, one && styles.round, on && styles.boxOn]}>
                  {on && <Icon name="check" size={18} color={colors.white} />}
                </View>
                <Text kind="strong" style={styles.fill}>
                  {name}
                </Text>
                {i < choices.length - 1 && <View style={styles.line} />}
              </Touch>
            );
          })}
        </View>
        {from && ![sure, ...choices].some((field) => field?.name === from) && (
          <Text kind="small" tone="muted" style={styles.from}>
            {cameFrom(from)}
          </Text>
        )}
      </ScrollView>
      <View style={[styles.foot, { paddingBottom: bottom + space.m }]}>
        {error && <Text accessibilityRole="alert">{error}</Text>}
        <Button title="Continue" busy={busy} disabled={picks.length < pick} onPress={onContinue} />
      </View>
    </View>
  );
}

const BOX = 24;

const styles = StyleSheet.create({
  fill: { flex: 1 },
  head: {
    gap: space.xs,
    paddingHorizontal: edge,
    paddingTop: space.s,
    paddingBottom: space.l,
    backgroundColor: colors.green,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    paddingHorizontal: edge,
    paddingVertical: space.s,
  },
  on: { backgroundColor: colors.tint },
  box: {
    width: BOX,
    height: BOX,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 4,
    borderWidth: 2,
    borderColor: colors.outline,
    backgroundColor: colors.white,
  },
  round: { borderRadius: BOX / 2 },
  boxOn: { borderColor: colors.ink, backgroundColor: colors.ink },
  line: {
    position: 'absolute',
    left: edge + BOX + space.m,
    right: 0,
    bottom: 0,
    height: 1,
    backgroundColor: colors.line,
  },
  from: { paddingHorizontal: edge, paddingTop: space.m, paddingBottom: space.l },
  foot: {
    gap: space.s,
    paddingHorizontal: edge,
    paddingTop: space.m,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    backgroundColor: colors.white,
  },
});
