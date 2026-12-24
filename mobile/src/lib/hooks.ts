import { useEffect, useState, useSyncExternalStore } from 'react';

import { getSession, subscribe } from './api';

export const useSession = () => useSyncExternalStore(subscribe, getSession, getSession);

type Result<T> = { data?: T; error?: string };

/** Load data for a screen. `load` must be a function that stays the same between renders. */
export function useLoad<T>(load: () => Promise<T>) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result<T>>({});

  useEffect(() => {
    let active = true;
    load().then(
      (data) => active && setResult({ data }),
      (error: Error) => active && setResult({ error: error.message }),
    );
    return () => {
      active = false;
    };
  }, [load, attempt]);

  const retry = () => {
    setResult({});
    setAttempt((n) => n + 1);
  };
  return { ...result, retry };
}
