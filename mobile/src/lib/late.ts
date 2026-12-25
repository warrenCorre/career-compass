import { useEffect, useState } from 'react';

/** Whether this has been on screen for longer than `ms`. */
export function useLate(ms: number) {
  const [late, setLate] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setLate(true), ms);
    return () => clearTimeout(timer);
  }, [ms]);
  return late;
}
