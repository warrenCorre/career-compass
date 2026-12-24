import { getMe, request } from '../api';
import { hasProgress, loadStart, shareText, submit, type Progress } from '../assessment';

let mockSaved: string | null = null;
jest.mock('../storage', () => ({
  loadProgress: async () => mockSaved,
  saveProgress: async (progress: string | null) => {
    mockSaved = progress;
  },
}));
jest.mock('../api', () => ({ getMe: jest.fn(), request: jest.fn() }));

const questions = [
  { id: 'tech.1', text: 'One' },
  { id: 'arts.1', text: 'Two' },
];
const second = { fields: [], choices: [], pick: 0, questions: [{ id: 'arts.film.can', text: 'Three' }] };
const progress: Progress = { user: 'maya', version: 1, first: [2, 5], picks: ['arts'], second: [4] };

beforeEach(() => {
  mockSaved = JSON.stringify(progress);
  jest.mocked(getMe).mockResolvedValue({ id: 'maya' } as never);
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
