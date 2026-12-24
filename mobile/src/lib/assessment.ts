import type { components } from './api-types';
import { getMe, request } from './api';
import { loadProgress, saveProgress } from './storage';

type Schemas = components['schemas'];
export type Question = Schemas['QuestionOut'];
export type SecondPart = Schemas['SecondPartOut'];
export type Assessment = Schemas['AssessmentOut'];
export type CourseMatch = Schemas['CourseMatchOut'];

export const CHOICES = [
  { value: 5, label: 'Very much like me' },
  { value: 4, label: 'Like me' },
  { value: 3, label: 'Somewhat like me' },
  { value: 2, label: 'Not much like me' },
  { value: 1, label: 'Not like me at all' },
];

/** Answers so far. They are listed in the order of the questions, which keeps this small. */
export type Progress = {
  user: string;
  version: number;
  first: number[];
  picks: string[];
  second: number[];
};

/** Everything the assessment screen needs to start, or to carry on from last time. */
export type Start = { questions: Question[]; second: SecondPart | null; progress: Progress };

const withIds = (questions: Question[], answers: number[]) =>
  Object.fromEntries(answers.map((value, i) => [questions[i].id, value]));

export function getSecondPart(questions: Question[], progress: Progress): Promise<SecondPart> {
  const body = { answers: withIds(questions, progress.first), picks: progress.picks };
  return request('/assessment/questions', { method: 'POST', body });
}

export async function submit(questions: Question[], second: SecondPart, progress: Progress) {
  const answers = {
    ...withIds(questions, progress.first),
    ...withIds(second.questions, progress.second),
  };
  await request('/assessment', { method: 'POST', body: { answers, picks: progress.picks } });
  await saveProgress(null);
}

export const getLatest = () => request<Assessment | null>('/assessment/latest');

async function loadOwnProgress(user: string): Promise<Progress | null> {
  try {
    const saved: Progress | null = JSON.parse((await loadProgress()) ?? 'null');
    // Someone else may have used this phone.
    return saved?.user === user ? saved : null;
  } catch {
    return null;
  }
}

export async function hasProgress(): Promise<boolean> {
  return !!(await loadOwnProgress((await getMe()).id));
}

export async function loadStart(): Promise<Start> {
  const [me, { version, questions }] = await Promise.all([
    getMe(),
    request<Schemas['FirstPartOut']>('/assessment/questions'),
  ]);
  const saved = await loadOwnProgress(me.id);
  // Answers to older questions can't be used.
  const progress =
    saved?.version === version ? saved : { user: me.id, version, first: [], picks: [], second: [] };
  const firstDone = progress.first.length === questions.length;
  return { questions, progress, second: firstDone ? await getSecondPart(questions, progress) : null };
}

/** Put an answer in, or change one. */
export const setAnswer = (answers: number[], index: number, value: number) =>
  Object.assign([...answers], { [index]: value });

export const LEVELS = { strong: 'Strong match', good: 'Good match', possible: 'Possible match' };

/** What a student sends to family or a counselor. The student's name and answers stay out of it. */
export function shareText(matches: Pick<CourseMatch, 'name' | 'level'>[]) {
  const list = matches.map((match, i) => `${i + 1}. ${match.name} (${LEVELS[match.level].toLowerCase()})`);
  return `My college course matches from CareerCompass:\n\n${list.join('\n')}\n\nWhat do you think?`;
}
