import type { CourseDetail } from '@/lib/api';

import { shareCourse } from '../share';

const course: CourseDetail = {
  code: 'BSN',
  name: 'Bachelor of Science in Nursing',
  field: 'Health & Medical Science',
  jobs: [{ code: '1', title: 'Registered Nurses', description: '', tasks: [] }],
  pay: { year: 2024, industry: 'Human Health', monthly: 20351, monthly_all: 21544 },
  exam: { name: 'Nurses', url: 'https://www.prc.gov.ph/' },
  guide: null,
  sources: [
    { name: 'O*NET', publisher: 'U.S. Department of Labor', url: '' },
    { name: 'Occupational Wages Survey', publisher: 'Philippine Statistics Authority', url: '' },
  ],
};

test('a shared average pay says that it is not a starting salary, and where it comes from', () => {
  const text = shareCourse(course);
  expect(text).toContain('₱20,351');
  expect(text).toContain("isn't a starting salary");
  expect(text).toContain('Philippine Statistics Authority');
});

test('what is not known is left out, with its source', () => {
  const text = shareCourse({ ...course, pay: null, exam: null });
  expect(text).not.toMatch(/pay|₱|Statistics|Board exam|null|false/i);
  expect(text).toContain('Registered Nurses');
});
