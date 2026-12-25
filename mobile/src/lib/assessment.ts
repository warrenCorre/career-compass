import type { components } from './api-types';
import { ApiError, request, whoAmI } from './api';
import { drop, load, peek, put } from './cache';
import { loadProgress, saveProgress } from './storage';

type Schemas = components['schemas'];
export type Question = Schemas['QuestionOut'];
export type SecondPart = Schemas['SecondPartOut'];
export type Assessment = Schemas['AssessmentOut'];
export type CourseMatch = Schemas['CourseMatchOut'];
export type Skill = Schemas['SkillOut'];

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
  /** The fields that the second part's answers are about. */
  about?: string;
  /** How many questions there are, once the second part is known. */
  total?: number;
  /** The code of the course that made them start, to come back to with the results. */
  course?: string;
};

/** Everything the assessment screen needs to start, or to carry on from last time. */
export type Start = { questions: Question[]; second: SecondPart | null; progress: Progress };

const nothingYet = (user: string, version: number): Progress => ({
  user,
  version,
  first: [],
  picks: [],
  second: [],
});

/** Throws the answers away. */
export function startOver({ user, version }: Progress): Progress {
  saveProgress(user, null).catch(() => {});
  return nothingYet(user, version);
}

export type Place = { step: 'first' | 'fields' | 'second' | 'send'; index: number };

/** Where to carry on. */
export function placeOf({ questions, second, progress }: Start): Place {
  const answered = progress.second.length;
  if (progress.first.length < questions.length) return { step: 'first', index: progress.first.length };
  if (!second?.questions.length || !answered) return { step: 'fields', index: 0 };
  if (answered < second.questions.length) return { step: 'second', index: answered };
  return { step: 'send', index: 0 };
}

const FIRST_PART = 1 / 3;

/**
 * How full the bar is, from 0 to 1. Nobody knows how long part two is until part one is done, so
 * part one always fills a third. That way the bar never falls back.
 */
export function shareDone({ step, index }: Place, { questions, second }: Omit<Start, 'progress'>) {
  if (step === 'first') return (index / questions.length) * FIRST_PART;
  if (step === 'fields') return FIRST_PART;
  if (step === 'send') return 1;
  return FIRST_PART + (index / second!.questions.length) * (1 - FIRST_PART);
}

/**
 * What still counts now that the leading fields are known. Changing an answer in part one can change
 * them, and then the picks and the answers about the old fields don't belong anymore.
 */
export function settle(progress: Progress, part: SecondPart, from?: string): Progress {
  const kept = progress.picks.filter((pick) => part.choices.some(({ key }) => key === pick));
  const own = part.choices.filter(({ name }) => name === from).map(({ key }) => key);
  const picks = kept.length && kept.length <= part.pick ? kept : own;
  // There are no questions while the student still has to choose.
  if (!part.questions.length) return { ...progress, picks, total: undefined };
  const about = part.fields.map(({ key }) => key).join();
  const same = (progress.about ?? about) === about;
  const total = progress.first.length + part.questions.length;
  return { ...progress, picks, about, total, second: same ? progress.second : [] };
}

const withIds = (questions: Question[], answers: number[]) =>
  Object.fromEntries(answers.map((value, i) => [questions[i].id, value]));

/** The second part, as it was for these answers and picks. */
type KeptPart = { asked: string; part: SecondPart };

export async function getSecondPart(questions: Question[], progress: Progress): Promise<SecondPart> {
  const body = { answers: withIds(questions, progress.first), picks: progress.picks };
  const asked = JSON.stringify(body);
  try {
    const part = await request<SecondPart>('/assessment/questions', { method: 'POST', body });
    put<KeptPart>('second-part', { asked, part });
    return part;
  } catch (error) {
    const kept = peek<KeptPart>('second-part')?.data;
    // Without signal they can carry on, as long as nothing in the first part changed.
    if (error instanceof ApiError && !error.status && kept?.asked === asked) return kept.part;
    throw error;
  }
}

export async function submit(questions: Question[], second: SecondPart, progress: Progress) {
  const answers = {
    ...withIds(questions, progress.first),
    ...withIds(second.questions, progress.second),
  };
  const result = await request<Assessment>('/assessment', {
    method: 'POST',
    body: { answers, picks: progress.picks },
  });
  // Before the result shows, or Home would still offer to carry on. The result has arrived, so a
  // phone that can't clear the answers is no reason to say it failed.
  await saveProgress(progress.user, null).catch(() => {});
  const before = peek<Assessment[]>('results')?.data;
  if (before) put('results', [result, ...before.filter((old) => old.id !== result.id)]);
  else drop('results');
}

/** Every result of the student, latest first. */
export const getResults = () => request<Assessment[]>('/assessment');

const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');

export function showDay(time: string) {
  const day = new Date(time);
  return `${MONTHS[day.getMonth()]} ${day.getDate()}, ${day.getFullYear()}`;
}

/** Days that tell results apart, with the time when two are from the same day. */
export function dayLabels(times: string[]) {
  const days = times.map(showDay);
  return times.map((time, i) => {
    if (days.filter((day) => day === days[i]).length === 1) return days[i];
    const at = new Date(time);
    const minutes = String(at.getMinutes()).padStart(2, '0');
    return `${days[i]}, ${at.getHours() % 12 || 12}:${minutes} ${at.getHours() < 12 ? 'AM' : 'PM'}`;
  });
}

async function loadOwnProgress(user: string): Promise<Progress | null> {
  try {
    return JSON.parse((await loadProgress(user)) ?? 'null');
  } catch {
    return null;
  }
}

/** How many questions of an unfinished assessment are answered, and of how many when that is known. */
export async function answeredSoFar(): Promise<{ answered: number; total?: number }> {
  const progress = await loadOwnProgress((await whoAmI()).id);
  if (!progress) return { answered: 0 };
  return { answered: progress.first.length + progress.second.length, total: progress.total };
}

const getFirstPart = () => request<Schemas['FirstPartOut']>('/assessment/questions');

/** The newest questions, or without signal the ones the phone has. */
const loadFirstPart = () =>
  load('questions', getFirstPart).catch((error) => {
    const kept = peek<Schemas['FirstPartOut']>('questions');
    if (!kept) throw error;
    return kept.data;
  });

export async function loadStart(): Promise<Start> {
  const [me, { version, questions }] = await Promise.all([whoAmI(), loadFirstPart()]);
  const saved = await loadOwnProgress(me.id);
  // Answers to older questions can't be used.
  const progress = saved?.version === version ? saved : nothingYet(me.id, version);
  if (progress.first.length < questions.length) return { questions, progress, second: null };
  const second = await getSecondPart(questions, progress);
  return { questions, second, progress: settle(progress, second) };
}

/** Put an answer in, or change one. */
export const setAnswer = (answers: number[], index: number, value: number) =>
  Object.assign([...answers], { [index]: value });

export const LEVELS = { strong: 'Strong match', good: 'Good match', possible: 'Possible match' };

const SKILL_GROUPS: { kind: Skill['kind']; title: string }[] = [
  { kind: 'strength', title: 'You enjoy and are good at' },
  { kind: 'enjoy', title: 'You enjoy' },
  { kind: 'able', title: 'You are good at' },
];

/** The student's skills in the groups to show, without the empty ones. */
export const groupSkills = (skills: Skill[]) =>
  SKILL_GROUPS.map((group) => ({
    ...group,
    skills: skills.filter((s) => s.kind === group.kind).map((s) => s.label),
  })).filter((group) => group.skills.length);

/** What a student sends to family or a counselor. The student's name and answers stay out of it. */
export function shareText(matches: Pick<CourseMatch, 'name' | 'level'>[]) {
  const list = matches.map((match, i) => `${i + 1}. ${match.name} (${LEVELS[match.level].toLowerCase()})`);
  return `My college course matches from CareerCompass:\n\n${list.join('\n')}\n\nWhat do you think?`;
}
