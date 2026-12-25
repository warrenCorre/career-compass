import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler } from 'react-native';

import { Button } from '@/components/button';
import { Text } from '@/components/text';
import { ChooseFields, NextFields } from '@/features/assessment/fields';
import { Frame } from '@/features/assessment/frame';
import { Intro } from '@/features/assessment/intro';
import { Opening, Page, Waiting } from '@/features/assessment/page';
import { TURN } from '@/features/assessment/progress';
import { FADE, QuestionView } from '@/features/assessment/question';
import { ApiError } from '@/lib/api';
import { ask } from '@/lib/ask';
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
import { arrived, tick } from '@/lib/haptics';
import { goBack } from '@/lib/links';
import { hideNotice, notify } from '@/lib/notice';
import { saveProgress } from '@/lib/storage';

/** The needle turns, and then there is a moment to see where it points. */
const SHOW_CHOICE = TURN.duration + 150;
/** A server that answers within this time doesn't get a waiting screen. */
const HOLD = 400;

function leave(answered: number) {
  goBack();
  if (answered) notify('Your answers are kept. You can carry on any time.');
}

export default function AssessmentScreen() {
  const { field, course } = useLocalSearchParams<{ field?: string; course?: string }>();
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
    hideNotice();
    open();
    answeredSoFar().then(
      ({ answered }) => setUnfinished(answered > 0),
      () => setUnfinished(true),
    );
  }, [open]);

  if (!ready && unfinished === false) {
    return <Intro from={field} onBack={() => leave(0)} onStart={() => setReady(true)} />;
  }
  if (start) {
    const reload = async () => {
      await saveProgress(start.progress.user, null).catch(() => {});
      setStart(undefined);
      open();
    };
    return <Questions start={start} field={field} course={course} reload={reload} />;
  }
  const retry = () => {
    setError(undefined);
    open();
  };
  return (
    <Frame onBack={() => leave(0)}>
      {error ? (
        <Page title="The questions didn't load" action={<Button title="Try again" kind="white" onPress={retry} />}>
          <Text tone="white">{error}</Text>
        </Page>
      ) : (
        <Opening />
      )}
    </Frame>
  );
}

type QuestionsProps = {
  start: Start;
  field?: string;
  course?: string;
  /** Get the newest questions, without the answers. */
  reload: () => void;
};

function Questions({ start, field, course, reload }: QuestionsProps) {
  const { questions } = start;
  const navigation = useNavigation();
  const [progress, setProgress] = useState<Progress>(() => ({
    ...start.progress,
    course: course ?? start.progress.course,
  }));
  const [second, setSecond] = useState(start.second);
  const [place, setPlace] = useState(() => placeOf(start));
  const [resumed, setResumed] = useState(start.progress.first.length > 0);
  const [busy, setBusy] = useState(false);
  // The last question of a part stays while the server is quick.
  const [holding, setHolding] = useState(false);
  const [error, setError] = useState<Error>();
  /** The answer that was just given, until the next question comes. */
  const given = useRef<{ value: number; timer: ReturnType<typeof setTimeout> }>(undefined);
  const readableAt = useRef(0);
  const hold = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** Goes up when something else is asked for, or when they go back. A late answer is then ignored. */
  const asked = useRef(0);

  const stopMoving = () => {
    clearTimeout(given.current?.timer);
    given.current = undefined;
  };
  useEffect(
    () => () => {
      clearTimeout(given.current?.timer);
      clearTimeout(hold.current);
    },
    [],
  );

  const answered = progress.first.length + progress.second.length;

  const keep = (next: Progress) => {
    setProgress(next);
    // Losing this only means answering again, so a full or locked phone shouldn't stop anyone.
    saveProgress(next.user, JSON.stringify(next)).catch(() => {});
  };

  const go = (next: Place) => {
    setPlace(next);
    setError(undefined);
    setHolding(false);
    readableAt.current = Date.now() + FADE;
  };

  /** `current` says whether they are still waiting for this. */
  const run = (work: (current: () => boolean) => Promise<void>) => {
    const mine = ++asked.current;
    const current = () => mine === asked.current && navigation.isFocused();
    hideNotice();
    setResumed(false);
    setBusy(true);
    setError(undefined);
    work(current).catch((e: Error) => {
      if (mine !== asked.current) return;
      setError(e);
      setBusy(false);
    });
  };

  const holdQuestion = () => {
    clearTimeout(hold.current);
    setHolding(true);
    hold.current = setTimeout(() => setHolding(false), HOLD);
  };

  const openFields = (next: Progress) => {
    setSecond(null);
    go({ step: 'fields', index: 0 });
    run(async (current) => {
      const part = await getSecondPart(questions, next);
      if (!current()) return;
      keep(settle(next, part, field));
      setSecond(part);
      setBusy(false);
    });
  };

  const openSecond = () =>
    run(async (current) => {
      const part = second!.choices.length ? await getSecondPart(questions, progress) : second!;
      if (!current()) return;
      const next = settle(progress, part);
      keep(next);
      setSecond(part);
      setBusy(false);
      const to = placeOf({ questions, second: part, progress: next });
      go(to.step === 'fields' ? { step: 'second', index: 0 } : to);
    });

  const send = (next: Progress) => {
    go({ step: 'send', index: 0 });
    run(async (current) => {
      try {
        await submit(questions, second!, next);
      } catch (e) {
        if (!navigation.isFocused()) notify("Couldn't send your answers. They're kept on this phone.");
        throw e;
      }
      if (!current()) return notify('Your results are ready.');
      // What is on screen stays as it is while the results open.
      clearTimeout(hold.current);
      arrived();
      hideNotice();
      router.dismissTo({ pathname: '/results', params: { course: next.course } });
    });
  };

  const answer = (value: number) => {
    const { step, index } = place;
    if (step !== 'first' && step !== 'second') return;
    // The next question isn't there yet, so this tap was for the one before.
    if (Date.now() < readableAt.current) return;
    // The second half of a double tap. Another answer is a correction, and that counts.
    if (given.current?.value === value) return;
    stopMoving();
    tick();
    setResumed(false);
    // Another answer in part one can change what part two is about, and how long it is.
    const total = step === 'first' ? undefined : progress.total;
    const next = { ...progress, total, [step]: setAnswer(progress[step], index, value) };
    keep(next);
    const count = step === 'first' ? questions.length : second!.questions.length;
    const timer = setTimeout(() => {
      given.current = undefined;
      if (index + 1 < count) return go({ step, index: index + 1 });
      if (step === 'first') openFields(next);
      else send(next);
      holdQuestion();
    }, SHOW_CHOICE);
    given.current = { value, timer };
  };

  const pick = (key: string) => {
    const others = progress.picks.filter((other) => other !== key);
    const isNew = others.length === progress.picks.length;
    if (isNew && second!.pick > 1 && others.length === second!.pick) {
      notify(`You can choose ${second!.pick}. Untick one first.`);
      return;
    }
    tick();
    hideNotice();
    const picks = !isNew ? others : second!.pick === 1 ? [key] : [...others, key];
    keep({ ...progress, picks, total: undefined });
  };

  const { step, index } = place;

  const close = () => {
    if (step !== 'send' || !busy) return leave(answered);
    goBack();
    notify('Your answers are still being sent.');
  };

  const back = () => {
    if (step === 'send' && busy) return close();
    stopMoving();
    asked.current += 1;
    setBusy(false);
    if (step === 'send') go({ step: 'second', index: second!.questions.length - 1 });
    else if (step === 'fields') go({ step: 'first', index: questions.length - 1 });
    else if (index > 0) go({ step, index: index - 1 });
    else if (step === 'second') go({ step: 'fields', index: 0 });
    else leave(answered);
  };

  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      back();
      return true;
    });
    return () => listener.remove();
  });

  const clear = async () => {
    const sure = await ask({
      title: 'Start over?',
      text: `${answered === 1 ? 'Your answer' : `Your ${answered} answers`} will be cleared, and you begin at the first question.`,
      yes: 'Start over',
      no: 'Keep my answers',
      danger: true,
    });
    if (!sure) return;
    setResumed(false);
    setSecond(null);
    setProgress({ ...startOver(progress), course: progress.course });
    go({ step: 'first', index: 0 });
  };

  // The question on screen, which is still the last one of its part while `holding`.
  let shown: { part: 'first' | 'second'; index: number } | undefined;
  if (step === 'first' || step === 'second') shown = { part: step, index };
  else if (holding && step === 'send') shown = { part: 'second', index: second!.questions.length - 1 };
  else if (holding && !second) shown = { part: 'first', index: questions.length - 1 };

  const count = questions.length + (second?.questions.length ?? 0);
  const outdated = error instanceof ApiError && error.status === 400;

  let title;
  if (shown?.part === 'first') title = `${shown.index + 1} of about 50`;
  else if (shown) title = `${questions.length + shown.index + 1} of ${count}`;
  else if (step === 'send') title = `${count} of ${count}`;
  else if (second && second.pick > 1) title = `${progress.picks.length} of ${second.pick} chosen`;
  else title = 'Part 1 done';

  let content;
  if (shown) {
    const list = shown.part === 'first' ? questions : second!.questions;
    content = (
      <QuestionView
        text={list[shown.index].text}
        chosen={progress[shown.part][shown.index]}
        onAnswer={answer}
        onStartOver={resumed ? clear : undefined}
      />
    );
  } else if (outdated) {
    content = (
      <Page title="Please start again" action={<Button title="Start over" kind="white" onPress={reload} />}>
        <Text tone="white">The questions have changed since you answered them, so these answers can&apos;t be used.</Text>
      </Page>
    );
  } else if (step === 'send') {
    content = busy ? (
      <Waiting title="Finding your courses" text="We compare your answers with every course in your two fields." />
    ) : (
      <Page
        title={error ? "Your answers aren't sent yet" : 'You answered every question'}
        action={
          <Button title={error ? 'Try again' : 'Send my answers'} kind="white" onPress={() => send(progress)} />
        }
      >
        {error && (
          <Text tone="white" accessibilityRole="alert">
            {error.message}
          </Text>
        )}
        <Text tone="white">
          {error ? 'Your answers are safe on this phone.' : 'Send your answers to see the courses that fit you.'}
        </Text>
      </Page>
    );
  } else if (second) {
    const props = { part: second, from: field, busy, error: error?.message, onContinue: openSecond };
    content = second.choices.length ? (
      <ChooseFields {...props} picks={progress.picks} onPick={pick} />
    ) : (
      <NextFields {...props} />
    );
  } else {
    content = error ? (
      <Page
        title="The next questions didn't load"
        action={<Button title="Try again" kind="white" onPress={() => openFields(progress)} />}
      >
        <Text tone="white" accessibilityRole="alert">
          {error.message}
        </Text>
      </Page>
    ) : (
      <Waiting title="Getting your next questions" />
    );
  }

  return (
    <Frame title={title} onBack={back} onLeave={close} done={shareDone(place, { questions, second })}>
      {content}
    </Frame>
  );
}
