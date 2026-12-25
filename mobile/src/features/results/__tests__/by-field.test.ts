import type { CourseMatch } from '@/lib/assessment';

import { byField } from '../by-field';

const match = (code: string, field: string) => ({ code, field }) as CourseMatch;

test('courses are under their field and keep their place in the whole list', () => {
  const fields = byField([match('N', 'Health'), match('T', 'Education'), match('P', 'Health')]);
  expect(fields.map(({ field, courses }) => [field, courses.map((c) => `${c.rank} ${c.match.code}`)])).toEqual([
    ['Health', ['1 N', '3 P']],
    ['Education', ['2 T']],
  ]);
});
