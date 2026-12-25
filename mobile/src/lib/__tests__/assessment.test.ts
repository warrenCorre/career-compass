import { whoAmI, request } from '../api';
import { dayLabels, groupSkills, hasProgress, loadStart, shareText, submit, type Progress } from '../assessment';

let mockSaved: string | null = null;
jest.mock('../storage', () => ({
  loadProgress: async () => mockSaved,
  saveProgress: async (progress: string | null) => {
    mockSaved = progress;
  },
}));
jest.mock('../api', () => ({ whoAmI: jest.fn(), request: jest.fn() }));

const questions = [
  { id: 'tech.1', text: 'One' },
  { id: 'arts.1', text: 'Two' },
];
const second = { fields: [], choices: [], pick: 0, questions: [{ id: 'arts.film.can', text: 'Three' }] };
const progress: Progress = { user: 'maya', version: 1, first: [2, 5], picks: ['arts'], second: [4] };

beforeEach(() => {
  mockSaved = JSON.stringify(progress);
  jest.mocked(whoAmI).mockResolvedValue({ id: 'maya' } as never);
  jest.mocked(request).mockReset();
  jest
    .mocked(request)
    .mockImplementation(async (_path, options) => (options?.method ? second : { version: 1, questions }));
});

test('an unfinished assessment carries on where the student left off', async () => {
  expect(await hasProgress()).toBe(true);
  expect(await loadStart()).toEqual({ questions, second, progress });
  expect(request).toHaveBeenLastCalledWith('/assessment/questions', {
    method: 'POST',
    body: { answers: { 'tech.1': 2, 'arts.1': 5 }, picks: ['arts'] },
  });
});

test.each([
  ['someone else on the same phone', { ...progress, user: 'ben' }],
  ['older questions', { ...progress, version: 0 }],
])('answers from %s are not used', async (_name, saved) => {
  mockSaved = JSON.stringify(saved);
  const start = await loadStart();
  expect(start.progress).toEqual({ user: 'maya', version: 1, first: [], picks: [], second: [] });
  expect(start.second).toBeNull();
});

test('answers are kept when sending them fails, and cleared once they arrive', async () => {
  jest.mocked(request).mockRejectedValueOnce(new Error('offline'));
  await expect(submit(questions, second, progress)).rejects.toThrow('offline');
  expect(mockSaved).not.toBeNull();

  await submit(questions, second, progress);
  expect(request).toHaveBeenLastCalledWith('/assessment', {
    method: 'POST',
    body: { answers: { 'tech.1': 2, 'arts.1': 5, 'arts.film.can': 4 }, picks: ['arts'] },
  });
  expect(mockSaved).toBeNull();
});

test('shared matches list the courses in order, in words', () => {
  const text = shareText([
    { name: 'Nursing', level: 'strong' },
    { name: 'Pharmacy', level: 'possible' },
  ]);
  expect(text).toContain('1. Nursing (strong match)\n2. Pharmacy (possible match)');
});

test('results from the same day can be told apart', () => {
  const at = (day: number, hour: number) => new Date(2027, 0, day, hour, 5).toISOString();
  expect(dayLabels([at(3, 15), at(3, 0), at(1, 9)])).toEqual([
    'Jan 3, 2027, 3:05 PM',
    'Jan 3, 2027, 12:05 AM',
    'Jan 1, 2027',
  ]);
});

test('strengths are grouped, and groups with nothing in them are left out', () => {
  const groups = groupSkills([
    { kind: 'able', label: 'fixing computers' },
    { kind: 'strength', label: 'writing code' },
    { kind: 'able', label: 'math and logic' },
  ]);
  expect(groups.map((g) => [g.kind, g.skills])).toEqual([
    ['strength', ['writing code']],
    ['able', ['fixing computers', 'math and logic']],
  ]);
});
