import { useEffect, useState, useSyncExternalStore } from 'react';

import { checkUsername, getSession, subscribe } from './api';
import { isUsername } from './validate';

export const useSession = () => useSyncExternalStore(subscribe, getSession, getSession);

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
