import { groupBy, split } from '../same';

test('what every course has is said once, and the rest stays with its own course', () => {
  const lists = [
    ['teacher', 'tutor', 'editor'],
    ['tutor', 'teacher'],
    ['teacher', 'coach'],
  ];
  expect(split(lists, (job) => job)).toEqual({
    shared: ['teacher'],
    own: [['tutor', 'editor'], ['tutor'], ['coach']],
  });
});

test('courses with the same answer are together, in the order they were chosen', () => {
  const pay = [
    { code: 'A', industry: 'health' },
    { code: 'B', industry: 'tech' },
    { code: 'C', industry: 'health' },
  ];
  const groups = groupBy(pay, ({ industry }) => industry);
  expect(groups.map(({ items }) => items.map(({ code }) => code))).toEqual([['A', 'C'], ['B']]);
});
