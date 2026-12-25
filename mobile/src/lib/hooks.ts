import { useNavigation } from 'expo-router';
import { useEffect, useState, useSyncExternalStore } from 'react';

import { checkUsername, getSession, subscribe } from './api';
import { isUsername } from './validate';

export const useSession = () => useSyncExternalStore(subscribe, getSession, getSession);

type Result<T> = { data?: T; error?: string };

/** Load data when a screen opens, and again when the student comes back to it. `load` must be a function that stays the same between renders. */
export function useLoad<T>(load: () => Promise<T>) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result<T>>({});
  const [refreshing, setRefreshing] = useState(false);

  const navigation = useNavigation();

  useEffect(() => {
    let active = true;
    load()
      .then(
        (data) => active && setResult({ data }),
        // What is already on screen stays there when loading it again fails.
        (error: Error) => active && setResult((old) => ({ ...old, error: error.message })),
      )
      .finally(() => active && setRefreshing(false));
    return () => {
      active = false;
    };
  }, [load, attempt]);

  // useFocusEffect can't do both: it doesn't run on the first screen after signing up.
  useEffect(() => {
    let left = false;
    const stopBlur = navigation.addListener('blur', () => {
      left = true;
    });
    const stopFocus = navigation.addListener('focus', () => {
      if (left) setAttempt((n) => n + 1);
      left = false;
    });
    return () => {
      stopBlur();
      stopFocus();
    };
  }, [navigation]);

  const retry = () => {
    setResult({});
    setAttempt((n) => n + 1);
  };
  /** For pulling down: what is on screen stays until the new data is there. */
  const refresh = () => {
    setRefreshing(true);
    setAttempt((n) => n + 1);
  };
  return { ...result, retry, refresh, refreshing };
}

/** Whether a username is free, once the student stops typing. Undefined while that isn't known. */
export function useUsernameFree(username: string): boolean | undefined {
  const name = username.trim();
  const [answer, setAnswer] = useState<{ name: string; free: boolean }>();
  useEffect(() => {
    if (!isUsername(name)) return;
    let active = true;
    const timer = setTimeout(() => {
      checkUsername(name).then(
        ({ available }) => active && setAnswer({ name, free: available }),
        // Signing up checks it again, so this can fail quietly.
        () => {},
      );
    }, 500);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [name]);
  return answer?.name === name ? answer.free : undefined;
}
