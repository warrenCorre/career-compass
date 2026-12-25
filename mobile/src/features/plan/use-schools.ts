import { useEffect, useState } from 'react';

import { getSchools, type SchoolQuery, type Schools } from '@/lib/api';

type Found = Schools & { query: SchoolQuery };

/** The schools for a search, page by page. */
export function useSchools(query: SchoolQuery) {
  const [found, setFound] = useState<Found>();
  const [problem, setProblem] = useState<{ query: SchoolQuery; message: string }>();
  const [attempt, setAttempt] = useState(0);
  const [adding, setAdding] = useState<{ to: Found; failed: boolean }>();

  useEffect(() => {
    let active = true;
    getSchools(query).then(
      (result) => active && setFound({ ...result, query }),
      (error: Error) => active && setProblem({ query, message: error.message }),
    );
    return () => {
      active = false;
    };
  }, [query, attempt]);

  // Only what belongs to the pages on screen counts, and not to an older search.
  const more = adding && adding.to === found ? (adding.failed ? 'failed' : 'loading') : undefined;

  async function loadMore() {
    if (!found || found.query !== query || more === 'loading') return;
    if (found.schools.length >= found.total) return;
    setAdding({ to: found, failed: false });
    try {
      const next = await getSchools(query, found.schools.length);
      setFound((now) =>
        now === found ? { ...now, schools: [...now.schools, ...next.schools] } : now,
      );
    } catch {
      setAdding({ to: found, failed: true });
    }
  }

  return {
    /** The last schools that arrived. They are from an older search until `ready`. */
    found,
    ready: found?.query === query,
    error: problem?.query === query && found?.query !== query ? problem.message : undefined,
    retry: () => {
      setProblem(undefined);
      setAttempt((n) => n + 1);
    },
    more,
    loadMore,
  };
}
