import { startWords } from '@/features/home/start-words';

test('says how far an unfinished assessment is, without a total that nobody knows yet', () => {
  expect(startWords({ answered: 3 }).big).toBe('3 of about 50');
  expect(startWords({ answered: 17, total: 46 }).big).toBe('17 of 46');
  // Kept by an older version of the app, which didn't note the total.
  expect(startWords({ answered: 51 }).big).toBe('51 questions');
});

test('offers to send answers that are complete, and only those', () => {
  expect(startWords({ answered: 46, total: 46 }).button).toBe('Send my answers');
  expect(startWords({ answered: 45, total: 46 }).button).toBeUndefined();
  expect(startWords({ answered: 0 }).button).toBeUndefined();
});
