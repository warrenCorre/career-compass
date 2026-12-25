import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';

import { Button, IconButton } from '@/components/button';
import { Sheet } from '@/components/controls';
import { Panel } from '@/components/list';
import { Screen } from '@/components/screen';
import { Loading, Problem } from '@/components/state';
import { Text } from '@/components/text';
import { FieldsView } from '@/features/assessment/fields';
import { Intro } from '@/features/assessment/intro';
import { ProgressBar } from '@/features/assessment/progress';
import { QuestionShapes, QuestionView, type Way } from '@/features/assessment/question';
import { SendView } from '@/features/assessment/send';
import { ApiError } from '@/lib/api';
import {
  answeredSoFar,
  getSecondPart,
  loadStart,
  placeOf,
  setAnswer,
  settle,
  shareDone,
  startOver,
  submit,
  type Assessment,
  type Place,
  type Progress,
  type Start,
} from '@/lib/assessment';
import { peek } from '@/lib/cache';
import { tick } from '@/lib/haptics';
import { goBack } from '@/lib/links';
import { notify } from '@/lib/notice';
import { saveProgress } from '@/lib/storage';
import { space } from '@/lib/theme';

/** Long enough to see which answer was chosen. */
const SHOW_CHOICE = 150;
/** A double tap must not answer the next question too. */
const DOUBLE_TAP = 300;

function leave(answered: number) {
  goBack();
  if (answered) notify('Your answers are kept. You can carry on any time.');
}

export default function AssessmentScreen() {
  const { field } = useLocalSearchParams<{ field?: string }>();
  const [start, setStart] = useState<Start>();
  const [error, setError] = useState<string>();
  // The intro is for a first assessment that isn't started yet.
  const [ready, setReady] = useState(() => !!peek<Assessment[]>('results')?.data.length);
  const [unfinished, setUnfinished] = useState<boolean>();

  const open = useCallback(
    () => loadStart().then(setStart, (e: Error) => setError(e.message)),
    [],
  );
  useEffect(() => {
    open();
    answeredSoFar().then(
      (count) => setUnfinished(count > 0),
      () => setUnfinished(true),
    );
  }, [open]);

  if (!ready && unfinished === false) {
    return <Intro from={field} onBack={() => leave(0)} onStart={() => setReady(true)} />;
  }
  if (start) {
    const reload = async () => {
      await saveProgress(null).catch(() => {});
      setStart(undefined);
      open();
    };
    return <Questions start={start} field={field} reload={reload} />;
  }
  return (
    <Screen title="Assessment" scroll={false} onBack={() => leave(0)}>
      <View style={error ? styles.failed : styles.fill}>
        <Loading
          error={error}
          retry={() => {
            setError(undefined);
            open();
          }}
        >
          <QuestionShapes />
        </Loading>
      </View>
    </Screen>
  );
}

type QuestionsProps = {
  start: Start;
  field?: string;
  /** Get the newest questions, without the answers. */
  reload: () => void;
};

function Questions({ start, field, reload }: QuestionsProps) {
  const { questions } = start;
  const navigation = useNavigation();
  const [progress, setProgress] = useState(start.progress);
  const [second, setSecond] = useState(start.second);
  const [place, setPlace] = useState(() => placeOf(start));
  const [way, setWay] = useState<Way>();
  const [resumed, setResumed] = useState(start.progress.first.length > 0);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error>();
  const [full, setFull] = useState(false);
  const moving = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lastTap = useRef(0);

  useEffect(() => () => clearTimeout(moving.current), []);

  const answered = progress.first.length + progress.second.length;

  const keep = (next: Progress) => {
    setProgress(next);
    // Losing this only means answering again, so a full or locked phone shouldn't stop anyone.
    saveProgress(JSON.stringify(next)).catch(() => {});
  };

  const go = (next: Place, direction: 'forward' | 'back' = 'forward') => {
    setPlace(next);
    setWay(direction);
    setError(undefined);
  };

  const run = (work: () => Promise<void>) => {
    setResumed(false);
    setBusy(true);
    setError(undefined);
    work().catch((e: Error) => {
      setError(e);
      setBusy(false);
    });
  };

  const openFields = (next: Progress) => {
    setSecond(null);
    go({ step: 'fields', index: 0 });
    run(async () => {
      const part = await getSecondPart(questions, next);
      // They may have left, and carried on in a new screen.
      if (!navigation.isFocused()) return;
      keep(settle(next, part, field));
      setSecond(part);
      setBusy(false);
    });
  };

  const openSecond = () =>
    run(async () => {
      const part = second!.choices.length ? await getSecondPart(questions, progress) : second!;
      if (!navigation.isFocused()) return;
      const next = settle(progress, part);
      keep(next);
      setSecond(part);
      setBusy(false);
      const to = placeOf({ questions, second: part, progress: next });
      go(to.step === 'fields' ? { step: 'second', index: 0 } : to);
    });

  const send = (next: Progress) => {
    go({ step: 'send', index: 0 });
    run(async () => {
      await submit(questions, second!, next);
      if (navigation.isFocused()) router.dismissTo('/results');
      else notify('Your results are ready.');
    });
  };

  const answer = (value: number) => {
    const { step, index } = place;
    if (step !== 'first' && step !== 'second') return;
    const now = Date.now();
    if (now - lastTap.current < DOUBLE_TAP) return;
    lastTap.current = now;
    tick();
    setResumed(false);
    const next = { ...progress, [step]: setAnswer(progress[step], index, value) };
    keep(next);
    const total = step === 'first' ? questions.length : second!.questions.length;
    moving.current = setTimeout(() => {
      if (index + 1 < total) go({ step, index: index + 1 });
      else if (step === 'first') openFields(next);
      else send(next);
    }, SHOW_CHOICE);
  };

  const pick = (key: string) => {
    tick();
    const others = progress.picks.filter((other) => other !== key);
    const isNew = others.length === progress.picks.length;
    const noRoom = isNew && others.length === second!.pick && second!.pick > 1;
    setFull(noRoom);
    if (noRoom) return;
    if (!isNew) keep({ ...progress, picks: others });
    else keep({ ...progress, picks: second!.pick === 1 ? [key] : [...others, key] });
  };

  const back = () => {
    if (busy) return;
    clearTimeout(moving.current);
    const { step, index } = place;
    if (step === 'send') go({ step: 'second', index: second!.questions.length - 1 }, 'back');
    else if (step === 'fields') go({ step: 'first', index: questions.length - 1 }, 'back');
    else if (index > 0) go({ step, index: index - 1 }, 'back');
    else if (step === 'second') go({ step: 'fields', index: 0 }, 'back');
    else leave(answered);
  };

  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      back();
      return true;
    });
    return () => listener.remove();
  });

  const clear = () => {
    setAsking(false);
    setResumed(false);
    setSecond(null);
    setProgress(startOver(progress));
    go({ step: 'first', index: 0 }, 'back');
  };

  const { step, index } = place;
  const list = step === 'first' ? questions : step === 'second' ? second!.questions : null;
  const title =
    step === 'first'
      ? `Question ${index + 1} of about 50`
      : step === 'second'
        ? `Question ${questions.length + index + 1} of ${questions.length + second!.questions.length}`
        : step === 'fields'
          ? 'Part 1 done'
          : 'Last step';

  // The questions changed while they were answering, so these answers can't be used anymore.
  const outdated = error instanceof ApiError && error.status === 400;
  const again = <Button title="Start over" onPress={reload} />;

  let footer;
  if (step === 'fields' && second) {
    footer = (
      <>
        {error && <Problem message={error.message} />}
        {second.pick > 1 && !error && (
          <Text kind="small" tone={full ? 'gold' : 'muted'} center accessibilityLiveRegion="polite">
            {full
              ? `You chose ${second.pick} already. Tap one to remove it.`
              : `${progress.picks.length} of ${second.pick} chosen`}
          </Text>
        )}
        {outdated ? again : (
          <Button
            title="Continue"
            busy={busy}
            disabled={progress.picks.length < second.pick}
            onPress={openSecond}
          />
        )}
      </>
    );
  } else if (step === 'send' && !busy) {
    footer = outdated ? again : (
      <Button title={error ? 'Try again' : 'See my courses'} onPress={() => send(progress)} />
    );
  }

  const carriedOn = resumed && (
    <Panel style={styles.resumed}>
      <Text kind="small" style={styles.stopped}>
        Welcome back
      </Text>
      <Button title="Start over" kind="text" onPress={() => setAsking(true)} />
    </Panel>
  );

  return (
    <Screen
      title={title}
      onBack={back}
      actions={<IconButton icon="close" label="Leave the assessment" onPress={() => leave(answered)} />}
      top={<ProgressBar done={shareDone(place, { questions, second })} />}
      footer={footer}
      scroll={!list}
    >
      {list ? (
        <QuestionView
          text={list[index].text}
          chosen={progress[step as 'first' | 'second'][index]}
          way={way}
          onAnswer={answer}
        >
          {carriedOn}
        </QuestionView>
      ) : (
        <>
          {carriedOn}
          {step === 'send' ? (
            <SendView busy={busy} error={error} />
          ) : second ? (
            <FieldsView part={second} picks={progress.picks} onPick={pick} from={field} />
          ) : (
            <Loading error={error?.message} retry={() => openFields(progress)} />
          )}
        </>
      )}
      <Sheet title="Start over?" visible={asking} onClose={() => setAsking(false)}>
        <View style={styles.sheet}>
          <Text>
            {answered === 1 ? 'Your answer' : `Your ${answered} answers`} will be cleared, and you begin at the first question.
          </Text>
          <Button title="Keep my answers" onPress={() => setAsking(false)} />
          <Button title="Start over" kind="text" onPress={clear} />
        </View>
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  stopped: { flex: 1, paddingVertical: space.s },
  failed: { flex: 1, paddingHorizontal: space.l },
  resumed: { flexDirection: 'row', alignItems: 'center', paddingVertical: 0, paddingRight: 0 },
  sheet: { gap: space.m, paddingHorizontal: space.xl, paddingTop: space.s },
});
