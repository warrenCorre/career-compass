import { useNavigation } from 'expo-router';
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import {
  getAid,
  getCategories,
  getCourse,
  getFit,
  getMe,
  getSaved,
  setSaved,
  type SavedCourse,
} from './api';
import { answeredSoFar, getResults, type Assessment, type CourseMatch } from './assessment';
import { load, peek, put, subscribe, whose } from './cache';
import { tick } from './haptics';
import { useSession } from './hooks';
import { instantSwitch } from './instant';
import { notify } from './notice';

const MINUTE = 60_000;
const nothing = () => {};

/**
 * Something from the server. What the phone already has shows at once, and is renewed quietly when it
 * is older than `freshFor`. `error` can come together with older data. `get` must stay the same
 * between renders, and without a `key` nothing is asked for.
 */
function useKept<T>(key: string | null, get: () => Promise<T>, freshFor: number) {
  const entry = useSyncExternalStore(
    subscribe,
    () => (key ? peek<T>(key) : undefined),
  );
  const [problem, setProblem] = useState<{ key: string; message: string }>();
  const [refreshing, setRefreshing] = useState(false);
  const navigation = useNavigation();

  const update = useCallback(async () => {
    if (!key) return;
    try {
      await load(key, get);
      setProblem(undefined);
    } catch (error) {
      setProblem({ key, message: (error as Error).message });
    }
  }, [key, get]);

  useEffect(() => {
    const check = () => {
      const now = key && peek(key);
      if (!now || Date.now() - now.at > freshFor) update();
    };
    check();
    const onFocus = navigation.addListener('focus', check);
    // Phones keep an app open for days.
    const onReturn = AppState.addEventListener('change', (state) => {
      if (state === 'active' && navigation.isFocused()) check();
    });
    return () => {
      onFocus();
      onReturn.remove();
    };
  }, [key, freshFor, update, navigation]);

  return {
    data: entry?.data,
    /** When the data came from the server. */
    at: entry?.at,
    error: problem && problem.key === key ? problem.message : undefined,
    retry: () => {
      setProblem(undefined);
      update();
    },
    /** For pulling down. */
    refresh: async () => {
      setRefreshing(true);
      await update();
      setRefreshing(false);
    },
    refreshing,
  };
}

const useOwn = <T>(key: string, get: () => Promise<T>) =>
  useKept(useSession().status === 'signedIn' ? key : null, get, 5 * MINUTE);

export const useMe = () => useOwn('me', getMe);
/** Every result of the student, latest first. */
export const useResults = () => useOwn('results', getResults);
export const useSaved = () => useOwn('saved', getSaved);

export const useCategories = () => useKept('categories', getCategories, 60 * MINUTE);
export const useAid = () => useKept('aid', getAid, 60 * MINUTE);

export function useCourse(code: string) {
  const get = useCallback(() => getCourse(code), [code]);
  return useKept(`course:${code}`, get, 60 * MINUTE);
}

/**
 * How a course fits the student, and the result that says so: the newest one about its field. There
 * is no `result` when none is, and no `fit` until it is known.
 */
export function useFit(code: string, field?: string): { fit?: CourseMatch; result?: Assessment } {
  const result = useResults().data?.find(({ fields }) => !!field && fields.includes(field));
  const match = result?.matches.find((m) => m.code === code);
  const get = useCallback(() => getFit(code), [code]);
  const { data } = useKept(result && !match ? `fit:${result.id}:${code}` : null, get, Infinity);
  return { fit: match ?? data ?? undefined, result };
}

const saving = new Map<string, () => void>();

/** Save a course, or take it off the list. It shows right away, and goes back if that fails. */
export function toggleSaved(course: SavedCourse) {
  tick();
  const student = whose();
  const key = `${student} ${course.code}`;
  const running = saving.get(key);
  if (running) return running();
  const isSaved = !!peek<SavedCourse[]>('saved')?.data.some((c) => c.code === course.code);
  const toggle = instantSwitch(
    isSaved,
    (on) => setSaved(course.code, on),
    (on, problem) => {
      if (student !== whose()) return;
      const others = (peek<SavedCourse[]>('saved')?.data ?? []).filter((c) => c.code !== course.code);
      put('saved', on ? [course, ...others] : others);
      if (problem) notify(problem);
    },
  );
  saving.set(key, toggle);
  toggle().finally(() => saving.delete(key));
}

/** The answers of an unfinished assessment, and what the button to it should say. */
export function useAssessment() {
  const signedIn = useSession().status === 'signedIn';
  const { data: results, at } = useResults();
  const [{ answered, total }, setSoFar] = useState<{ answered: number; total?: number }>({ answered: 0 });
  const navigation = useNavigation();
  useEffect(() => {
    if (!signedIn) return;
    let active = true;
    const check = () =>
      answeredSoFar().then((soFar) => active && setSoFar(soFar), nothing);
    check();
    const stop = navigation.addListener('focus', check);
    return () => {
      active = false;
      stop();
    };
    // Results can arrive while they are already on another screen, and then nothing is unfinished.
    // By time and not by id, because sending the same answers again brings the same result.
  }, [signedIn, navigation, at]);
  const taken = !!results?.length;
  const label = answered
    ? 'Continue the assessment'
    : taken
      ? 'Take the assessment again'
      : 'Start the assessment';
  return { answered, total, taken, label };
}
