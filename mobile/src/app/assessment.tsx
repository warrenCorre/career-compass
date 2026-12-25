import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInRight } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Bar, Shapes } from '@/components/shapes';
import { Body, Button, Heading, Icon, Loading, Problem } from '@/components/ui';
import {
  CHOICES,
  getSecondPart,
  loadStart,
  setAnswer,
  submit,
  type Progress,
  type SecondPart,
  type Start,
} from '@/lib/assessment';
import { tick } from '@/lib/haptics';
import { useLoad } from '@/lib/hooks';
import { saveProgress } from '@/lib/storage';
import { colors, fonts } from '@/lib/theme';

let lastTap = 0;

/** A double tap must not answer the next question too. */
function isDoubleTap() {
  const now = Date.now();
  const tooSoon = now - lastTap < 250;
  if (!tooSoon) lastTap = now;
  return tooSoon;
}

type Place = { step: 'first' | 'fields' | 'second'; index: number };

function firstPlace({ questions, second, progress }: Start): Place {
  if (!second) return { step: 'first', index: progress.first.length };
  if (!progress.second.length) return { step: 'fields', index: 0 };
  const last = second.questions.length - 1;
  return { step: 'second', index: Math.min(progress.second.length, last) };
}

export default function AssessmentScreen() {
  const { data, error, retry } = useLoad(loadStart);
  if (!data) {
    return (
      <View style={styles.content}>
        <Loading error={error} retry={retry}>
          <Shapes style={styles.shapes}>
            <Bar width="45%" />
            <Bar height={8} round={4} />
            <Bar height={28} style={styles.titleShape} />
            <Bar width="70%" height={28} style={styles.lastLine} />
            {CHOICES.map(({ value }) => (
              <Bar key={value} height={56} round={14} />
            ))}
          </Shapes>
        </Loading>
      </View>
    );
  }
  return <Assessment start={data} />;
}

function Assessment({ start }: { start: Start }) {
  // Where they came from, if they were looking at a field.
  const { field } = useLocalSearchParams<{ field?: string }>();
  const { questions } = start;
  const { bottom } = useSafeAreaInsets();
  const [progress, setProgress] = useState(start.progress);
  const [second, setSecond] = useState(start.second);
  const [place, setPlace] = useState(() => firstPlace(start));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const keep = (next: Progress) => {
    setProgress(next);
    // Losing this only means answering again, so a full or locked phone shouldn't stop anyone.
    saveProgress(JSON.stringify(next)).catch(() => {});
  };

  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await work();
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  };

  const showFields = (next: Progress) =>
    run(async () => {
      const part = await getSecondPart(questions, next);
      // Changing an earlier answer can change the fields, and the picks with them.
      const own = part.choices.filter((choice) => choice.name === field).map(({ key }) => key);
      const kept = next.picks.filter((key) => part.choices.some((choice) => choice.key === key));
      const picks = kept.length ? kept : own;
      keep({ ...next, picks, second: sameQuestions(part, second) ? next.second : [] });
      setSecond(part);
      setPlace({ step: 'fields', index: 0 });
    });

  const startSecond = () =>
    run(async () => {
      let part = second!;
      if (part.choices.length) {
        part = await getSecondPart(questions, progress);
        if (!sameQuestions(part, second)) keep({ ...progress, second: [] });
        setSecond(part);
      }
      setPlace({ step: 'second', index: 0 });
    });

  const finish = (next: Progress) =>
    run(async () => {
      await submit(questions, second!, next);
      router.dismissTo('/results');
    });

  const answer = (value: number) => {
    const { step, index } = place;
    if (step === 'fields' || isDoubleTap()) return;
    tick();
    const next = { ...progress, [step]: setAnswer(progress[step], index, value) };
    keep(next);
    const total = step === 'first' ? questions.length : second!.questions.length;
    if (index + 1 < total) setPlace({ step, index: index + 1 });
    else if (step === 'first') showFields(next);
    else finish(next);
  };

  const back = () => {
    setError('');
    if (place.step === 'fields') setPlace({ step: 'first', index: questions.length - 1 });
    else if (place.index > 0) setPlace({ ...place, index: place.index - 1 });
    else setPlace({ step: 'fields', index: 0 });
  };

  if (place.step === 'fields') {
    const togglePick = (key: string) => {
      tick();
      const others = progress.picks.filter((pick) => pick !== key);
      if (others.length < progress.picks.length) keep({ ...progress, picks: others });
      else keep({ ...progress, picks: [...others, key].slice(-second!.pick) });
    };
    return (
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottom + 24 }]}>
        <Fields part={second!} picks={progress.picks} toggle={togglePick} from={field} />
        {!!error && <Problem message={error} />}
        <Button
          title="Continue"
          busy={busy}
          disabled={progress.picks.length < second!.pick}
          onPress={startSecond}
        />
        <Back onPress={back} disabled={busy} />
      </ScrollView>
    );
  }

  const list = place.step === 'first' ? questions : second!.questions;
  const chosen = progress[place.step][place.index];
  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottom + 24 }]}>
      <View style={styles.progress}>
        <Text style={styles.part}>
          Part {place.step === 'first' ? 1 : 2} of 2 · {place.index + 1} of {list.length}
        </Text>
        <View
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: list.length, now: place.index }}
          style={styles.track}
        >
          <View style={[styles.bar, { width: `${(place.index / list.length) * 100}%` }]} />
        </View>
      </View>
      <Animated.View
        key={list[place.index].id}
        entering={FadeInRight.duration(200)}
        style={styles.question}
      >
        <Heading style={styles.statement}>{list[place.index].text}</Heading>
        <View accessibilityRole="radiogroup" style={styles.choices}>
          {CHOICES.map(({ value, label }) => (
            <Choice
              key={value}
              label={label}
              selected={chosen === value}
              disabled={busy}
              onPress={() => answer(value)}
            />
          ))}
        </View>
      </Animated.View>
      {!!error && <Problem message={`${error} Your answers are saved. Tap your answer again.`} />}
      {busy && <Body style={styles.centered}>One moment…</Body>}
      {(place.step === 'second' || place.index > 0) && <Back onPress={back} disabled={busy} />}
    </ScrollView>
  );
}

const sameQuestions = (a: SecondPart, b: SecondPart | null) =>
  a.questions.map((q) => q.id).join() === b?.questions.map((q) => q.id).join();

type FieldsProps = { part: SecondPart; picks: string[]; toggle: (key: string) => void; from?: string };

function Fields({ part, picks, toggle, from }: FieldsProps) {
  const { choices, pick } = part;
  const sure = part.fields.filter((field) => !choices.some((c) => c.key === field.key));
  const missing = from && ![...sure, ...choices].some((field) => field.name === from) && (
    <Body>
      You started from {from}, but you said yes more to these. You can still open its courses any
      time.
    </Body>
  );
  if (!choices.length) {
    return (
      <>
        <Heading>You seem drawn to {sure.map((field) => field.name).join(' and ')}</Heading>
        <Body>Next, a few questions about what you enjoy and what you&apos;re good at there.</Body>
        {missing}
      </>
    );
  }
  return (
    <>
      <Heading>{pick === 1 ? 'Which one interests you more?' : 'Which two interest you most?'}</Heading>
      <Body>
        {sure.length
          ? `You seem drawn to ${sure[0].name}. These came next, and they tied.`
          : 'You liked these equally. The next questions will be about the two you choose.'}
      </Body>
      {missing}
      <View style={styles.choices}>
        {choices.map((field) => (
          <Choice
            key={field.key}
            label={field.name}
            many={pick > 1}
            selected={picks.includes(field.key)}
            onPress={() => toggle(field.key)}
          />
        ))}
      </View>
    </>
  );
}

type ChoiceProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
  disabled?: boolean;
  many?: boolean;
};

function Choice({ label, selected, onPress, disabled, many }: ChoiceProps) {
  return (
    <Pressable
      accessibilityRole={many ? 'checkbox' : 'radio'}
      aria-checked={selected}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.choice, (selected || pressed) && styles.selected]}
    >
      <Text style={styles.choiceText}>{label}</Text>
      {selected && <Icon name="check" size={22} color={colors.green} />}
    </Pressable>
  );
}

function Back({ onPress, disabled }: { onPress: () => void; disabled: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      hitSlop={8}
      onPress={onPress}
      style={styles.back}
    >
      <Text style={styles.backText}>Previous question</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 8, gap: 20 },
  shapes: { gap: 10 },
  titleShape: { marginTop: 10 },
  lastLine: { marginBottom: 30 },
  progress: { gap: 10 },
  part: { fontFamily: fonts.bold, fontSize: 14, color: colors.muted },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.greenSoft, overflow: 'hidden' },
  bar: { height: 8, borderRadius: 4, backgroundColor: colors.green },
  question: { gap: 20 },
  // Room for three lines, so that the answers stay in the same place under the thumb.
  statement: { fontSize: 25, lineHeight: 32, minHeight: 96 },
  choices: { gap: 10 },
  choice: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  selected: { borderColor: colors.green, backgroundColor: colors.greenSoft },
  choiceText: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 16, lineHeight: 22, color: colors.ink },
  centered: { textAlign: 'center' },
  back: { alignSelf: 'center', padding: 12 },
  backText: { fontFamily: fonts.bold, fontSize: 15, color: colors.green },
});
