import type { Category, SavedCourse } from '@/lib/api';

/** A course with the field it belongs to. The field isn't known until the fields are loaded. */
export type Listed = SavedCourse & { field?: string };

export const allCourses = (fields: Category[]): Listed[] =>
  fields.flatMap((field) =>
    field.courses.map(({ code, name }) => ({ code, name, field: field.name })),
  );

/** The codes that schools surely use for these courses. */
const REAL = 'BSCS BSIS BSIT BSMLS BSN BSPT BECEd BEED BSCE BSCpE BSEE BSIE BSME BFA BSHM BSA BSBA'.split(' ');
/** And where schools use another code than we do. */
const CORRECTED: Record<string, string> = { BSChemE: 'BSChE', BSEEcE: 'BSECE', BSOPT: 'BSOT', BSPE: 'BSNEd' };
/** Our codes that mean another course at schools, and what to search them by instead. */
const MISLEADING: Record<string, string> = { BSCA: 'BSCulinary', BSHRM: 'BSHumanResource', BSMT: 'BSMidwifery' };

/** What schools call a course for short, or nothing when that isn't sure. */
export const knownCode = (code: string): string | undefined => (REAL.includes(code) ? code : CORRECTED[code]);

/** What students call a course when that can't be read from its name or code. */
const ALSO_CALLED: [RegExp, string][] = [
  [/\bcomp?sci\b/, 'computer science'],
  [/\beng(r|g|ineer)\b/, 'engineering'],
  [/\bteach(er|ing)\b/, 'education'],
  [/\bnurse\b/, 'nursing'],
  [/^bs ?mt$|\bmed(ical)? ?tech\w*/, 'medical laboratory'],
  [/^bs ?pe$|\bphysical educ\w*/, 'mapeh'],
  [/\bmass ?comm?\w*/, 'communication'],
  [/\b(acctg|cpa)\b/, 'accountancy'],
  [/\bsped\b/, 'special needs'],
];
const DEGREE = /^(bachelors?( of( science| arts)?)?( in)?|bsc?|ab|ba)( |$)/;
const FILLERS = ['and', 'course', 'courses', 'degree', 'in', 'major', 'of'];

const toWords = (text: string) =>
  text
    .toLowerCase()
    // "B.S." and "BS" are the same.
    .replace(/[.']/g, '')
    .split(/[^a-z0-9ñ]+/)
    .filter(Boolean);

const withoutFillers = (words: string[]) => words.filter((word) => !FILLERS.includes(word));

function toQuery(typed: string) {
  const text = ALSO_CALLED.reduce(
    (now, [called, name]) => now.replace(called, name),
    toWords(typed).join(' '),
  );
  // "BS" in "BS Psychology" says little: here that course is an AB. On its own it is a search.
  const rest = text.replace(DEGREE, '') || (text.startsWith('bachelor') ? '' : text);
  const words = toWords(rest);
  const useful = withoutFillers(words);
  return useful.length ? useful : words;
}

function describe({ code, name, field = '' }: Listed) {
  const subject = withoutFillers(toWords(toWords(name).join(' ').replace(DEGREE, '')));
  const parts = toWords(knownCode(code) ?? MISLEADING[code] ?? code);
  return {
    code: parts.join(''),
    // BSIT is also searched as "IT", and Computer Science as "CS".
    shorts: [
      ...parts,
      ...parts.map((part) => part.replace(/^(bs|ab)/, '')),
      subject.map((word) => word[0]).join(''),
    ],
    subject,
    name: toWords(name),
    field: toWords(field),
  };
}

/** "nurs" fits "nursing", and so does "accounting" fit "accountancy": a long start, another ending. */
function fits(typed: string, word: string) {
  if (word.startsWith(typed)) return true;
  let same = 0;
  while (same < typed.length && typed[same] === word[same]) same += 1;
  return same >= 5 && typed.length - same <= 3 && word.length - same <= 4;
}

/** How well a course answers one word: its short code first, then its name, then its field. */
function scoreWord(word: string, about: ReturnType<typeof describe>) {
  if (about.shorts.includes(word)) return 4;
  if (about.subject.some((other) => fits(word, other))) return 3;
  if (about.shorts.some((short) => short.startsWith(word))) return 2;
  if (word.length > 2 && about.code.includes(word)) return 2;
  return about.field.some((other) => fits(word, other)) ? 1 : 0;
}

/** Courses that match every word, best first. The same search always gives the same list. */
export function searchCourses(courses: Listed[], typed: string): Listed[] {
  const typedWords = toWords(typed);
  if (!typedWords.length) return [];
  const words = toQuery(typed);
  const glued = typedWords.join('');
  const known = courses.map((course) => ({ course, about: describe(course) }));

  const found = known.flatMap(({ course, about }) => {
    const worst = Math.min(4, ...words.map((word) => scoreWord(word, about)));
    if (!words.length || !worst) return [];
    const exact = about.code.replace(/^(bs|ab)/, '') === glued.replace(/^(bs|ab)/, '');
    const first = fits(words[0], about.subject[0]);
    return [{ course, score: (exact ? 100 : 0) + worst * 10 + (first ? 1 : 0) }];
  });
  if (found.length) return found.sort((a, b) => b.score - a.score).map(({ course }) => course);

  // Words such as "bachelor" are in nearly every name, so they only count when nothing else fits.
  const named = known.filter(({ about }) =>
    typedWords.every((word) => about.name.some((other) => other.startsWith(word))),
  );
  if (named.length) return named.map(({ course }) => course);

  const [, noDegree] = /^(?:bs|ab|ba)(\w{2,})$/.exec(glued) ?? [];
  return noDegree ? searchCourses(courses, noDegree) : [];
}
