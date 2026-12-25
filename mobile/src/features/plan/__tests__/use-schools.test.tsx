import { act } from 'react';
import { createRoot } from 'test-renderer';

import { getSchools, type SchoolQuery, type Schools } from '@/lib/api';
import { useSchools } from '../use-schools';

jest.mock('@/lib/api', () => ({ getSchools: jest.fn() }));

const manila: SchoolQuery = { search: 'manila', region: '' };
const cebu: SchoolQuery = { search: 'cebu', region: '' };

const page = (...names: string[]) =>
  ({ total: 2, regions: [], schools: names.map((name) => ({ name })) }) as unknown as Schools;

/** The schools screen without its looks, with a server that answers only when told to. */
async function open() {
  const answers: { ok: (schools: Schools) => void; fail: () => void }[] = [];
  jest.mocked(getSchools).mockImplementation(
    () =>
      new Promise((resolve, reject) =>
        answers.push({ ok: resolve, fail: () => reject(new Error('No signal')) }),
      ),
  );
  let now!: ReturnType<typeof useSchools>;
  function Screen({ query }: { query: SchoolQuery }) {
    now = useSchools(query);
    return null;
  }
  const root = createRoot();
  const search = (query: SchoolQuery) => act(async () => root.render(<Screen query={query} />));
  // Not awaited inside, because the server answers later.
  const more = () => act(async () => void now.loadMore());
  await search(manila);
  return { answers, search, more, now: () => now, names: () => now.found?.schools.map((s) => s.name) };
}

test('schools of an older search never pass for the new ones', async () => {
  const { answers, search, more, now, names } = await open();
  await act(async () => answers[0].ok(page('Manila College')));
  expect(now().ready).toBe(true);

  await more();
  await search(cebu);
  expect(now().ready).toBe(false);

  await act(async () => answers[2].ok(page('Cebu College')));
  await act(async () => answers[1].ok(page('Second Manila College')));
  expect(now().ready).toBe(true);
  expect(names()).toEqual(['Cebu College']);
});

test('when the next page fails, trying again adds it', async () => {
  const { answers, more, now, names } = await open();
  await act(async () => answers[0].ok(page('Manila College')));
  await more();
  await act(async () => answers[1].fail());
  expect(now().more).toBe('failed');

  await more();
  await act(async () => answers[2].ok(page('Second Manila College')));
  expect(names()).toEqual(['Manila College', 'Second Manila College']);
});
