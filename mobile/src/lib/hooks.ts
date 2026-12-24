import { useNavigation } from 'expo-router';
import { useEffect, useState, useSyncExternalStore } from 'react';

import { getSession, subscribe } from './api';

export const useSession = () => useSyncExternalStore(subscribe, getSession, getSession);

type Result<T> = { data?: T; error?: string };

/** Load data when a screen opens, and again when the student comes back to it. `load` must be a function that stays the same between renders. */
export function useLoad<T>(load: () => Promise<T>) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result<T>>({});

  const navigation = useNavigation();

  useEffect(() => {
    let active = true;
    load().then(
      (data) => active && setResult({ data }),
      // What is already on screen stays there when loading it again fails.
      (error: Error) => active && setResult((old) => ({ ...old, error: error.message })),
    );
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
  return { ...result, retry };
}
