import { ApiError, whoAmI, request } from '../api';
import {
  answeredSoFar,
  dayLabels,
  groupSkills,
  loadStart,
  placeOf,
  setAnswer,
  settle,
  shareDone,
  shareText,
  startOver,
  submit,
  type Progress,
  type SecondPart,
  type Start,
} from '../assessment';
import { clear } from '../cache';

const mockSaved: Record<string, string | null> = {};
jest.mock('../storage', () => ({
  loadProgress: async (user: string) => mockSaved[user] ?? null,
  saveProgress: async (user: string, progress: string | null) => {
    mockSaved[user] = progress;
  },
}));
jest.mock('../api', () => ({
  whoAmI: jest.fn(),
  request: jest.fn(),
  // No signal.
  ApiError: class extends Error {
    status = 0;
  },
}));

const questions = [
  { id: 'tech.1', text: 'One' },
  { id: 'arts.1', text: 'Two' },
];
const field = (key: string) => ({ key, name: key.toUpperCase() });
/** The second part, for a student who chose from a tie between tech, arts and health. */
const partAbout = (keys: string[], pick = 1): SecondPart => ({
  fields: ['business', ...keys].map(field),
  choices: ['tech', 'arts', 'health'].map(field),
  pick,
  questions: keys.map((key) => ({ id: `${key}.film.can`, text: 'Three' })),
});
const second = partAbout(['arts']);
const progress: Progress = {
  user: 'maya',
  version: 1,
  first: [2, 5],
  picks: ['arts'],
  second: [4],
  about: 'business,arts',
  total: 3,
};

beforeEach(() => {
  clear();
  mockSaved.maya = JSON.stringify(progress);
  jest.mocked(whoAmI).mockResolvedValue({ id: 'maya' } as never);
  jest.mocked(request).mockReset();
  jest
    .mocked(request)
    .mockImplementation(async (_path, options) => (options?.method ? second : { version: 1, questions }));
});

test('an unfinished assessment carries on where the student left off', async () => {
  expect(await loadStart()).toEqual({ questions, second, progress });
  expect(request).toHaveBeenLastCalledWith('/assessment/questions', {
    method: 'POST',
    body: { answers: { 'tech.1': 2, 'arts.1': 5 }, picks: ['arts'] },
  });
});

test('without signal, it carries on with the questions that the phone has', async () => {
  await loadStart();
  jest.mocked(request).mockRejectedValue(new ApiError(0, ''));
  expect(await loadStart()).toEqual({ questions, second, progress });

  // Another answer in part one can lead to other fields, so the old second part is no use.
  mockSaved.maya = JSON.stringify({ ...progress, first: [2, 1] });
  await expect(loadStart()).rejects.toThrow();
});

test('home knows how many questions there are once part two is known', async () => {
  expect(await answeredSoFar()).toEqual({ answered: 3, total: 3 });
  // They took back a pick, so the second part can still get longer or shorter.
  mockSaved.maya = JSON.stringify(settle({ ...progress, picks: [] }, partAbout([])));
  expect((await answeredSoFar()).total).toBeUndefined();
});

const nothing = { version: 1, first: [], picks: [], second: [] };

test('answers to older questions are not used', async () => {
  mockSaved.maya = JSON.stringify({ ...progress, version: 0 });
  expect(await loadStart()).toMatchObject({ second: null, progress: { ...nothing, user: 'maya' } });
});

test('two students on one phone each keep their own answers', async () => {
  jest.mocked(whoAmI).mockResolvedValue({ id: 'ben' } as never);
  const start = await loadStart();
  expect(start.progress).toEqual({ ...nothing, user: 'ben' });
  await submit(questions, second, { ...progress, user: 'ben' });
  jest.mocked(whoAmI).mockResolvedValue({ id: 'maya' } as never);
  expect((await loadStart()).progress).toEqual(progress);
});

test('it opens on the first question without an answer, on every kind of screen', () => {
  const at = (first: number[], answers: number[], part: SecondPart | null = second) =>
    placeOf({ questions, second: part, progress: { ...progress, first, second: answers } });
  expect(at([], [], null)).toEqual({ step: 'first', index: 0 });
  expect(at([2], [], null)).toEqual({ step: 'first', index: 1 });
  expect(at([2, 5], [])).toEqual({ step: 'fields', index: 0 });
  // Everything is answered, but sending it failed.
  expect(at([2, 5], [4])).toEqual({ step: 'send', index: 0 });
  // They took back a pick after answering, so there are no questions yet.
  expect(at([2, 5], [4], partAbout([]))).toEqual({ step: 'fields', index: 0 });
});

test('answers about other fields are never used for the new ones', async () => {
  mockSaved.maya = JSON.stringify({ ...progress, picks: ['health'] });
  jest.mocked(request).mockImplementation(async (_path, options) =>
    options?.method ? partAbout(['health']) : { version: 1, questions },
  );
  expect((await loadStart()).progress).toMatchObject({ picks: ['health'], second: [] });
});

test('picks stay while they are still tied, and the field a guest came from is ticked', () => {
  const choose = (picks: string[], part: SecondPart, from?: string) =>
    settle({ ...progress, picks }, part, from).picks;
  expect(choose(['arts'], second, 'TECH')).toEqual(['arts']);
  expect(choose([], partAbout([]), 'TECH')).toEqual(['tech']);
  expect(choose([], partAbout([]), 'LAW')).toEqual([]);
  // Two were chosen before, and now there is room for one: the student chooses again.
  expect(choose(['arts', 'tech'], partAbout([]))).toEqual([]);
});

test('starting over clears the phone, and begins at the first question', async () => {
  const fresh = startOver(progress);
  expect(placeOf({ questions, second: null, progress: fresh })).toEqual({ step: 'first', index: 0 });
  expect(await answeredSoFar()).toEqual({ answered: 0 });
});

test.each([1, 28, 36, 80])('the progress bar never goes back when part two has %i questions', (length) => {
  const list = (count: number) => Array.from({ length: count }, (_, i) => ({ id: `${i}`, text: '' }));
  const start: Start = {
    questions: list(16),
    second: { ...second, questions: list(length) },
    progress: startOver(progress),
  };
  const shown: number[] = [];
  for (let i = 0; i <= 16 + length; i++) {
    shown.push(shareDone(placeOf(start), start));
    const part = start.progress.first.length < 16 ? 'first' : 'second';
    const answers = start.progress[part];
    start.progress = { ...start.progress, [part]: setAnswer(answers, answers.length, 3) };
  }
  expect(shown[0]).toBe(0);
  expect(shown.at(-1)).toBe(1);
  shown.forEach((share, i) => expect(share).toBeGreaterThanOrEqual(shown[i - 1] ?? 0));
});

test('answers are kept when sending them fails, and cleared once they arrive', async () => {
  jest.mocked(request).mockRejectedValueOnce(new Error('offline'));
  await expect(submit(questions, second, progress)).rejects.toThrow('offline');
  expect(mockSaved.maya).not.toBeNull();

  await submit(questions, second, progress);
  expect(request).toHaveBeenLastCalledWith('/assessment', {
    method: 'POST',
    body: { answers: { 'tech.1': 2, 'arts.1': 5, 'arts.film.can': 4 }, picks: ['arts'] },
  });
  expect(mockSaved.maya).toBeNull();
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
