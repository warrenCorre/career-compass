import courseJobs from '../../../../backend/app/data/course_jobs.json';
import { INDUSTRIES, payIsAbout } from '../pay';

test('every industry that a course uses has a plain name', () => {
  const used = Object.values(courseJobs).flatMap(({ industry }) => industry || []);
  expect(used.length).toBeGreaterThan(0);
  expect(used.filter((industry) => !INDUSTRIES[industry])).toEqual([]);
});

test('an industry that leaves people out says who', () => {
  const partly = Object.keys(INDUSTRIES).filter((industry) => industry.includes(' except '));
  expect(partly).not.toEqual([]);
  partly.forEach((industry) => expect(payIsAbout(industry)).toContain('counted'));
});

test('without an industry, the pay is about every one of them', () => {
  expect(payIsAbout(null)).toBe('The average for full-time workers in every industry.');
});
