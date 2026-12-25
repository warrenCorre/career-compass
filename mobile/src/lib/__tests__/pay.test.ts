import { payIsAbout } from '../pay';

test('a pay average says which industry it is about, and who it leaves out', () => {
  expect(payIsAbout('Construction')).toBe('Average in Construction.');
  expect(payIsAbout('Education except Public Education')).toBe(
    'Average in Education. Leaves out public education.',
  );
  expect(payIsAbout(null)).toBe('Average in all industries.');
});
