import type { School } from '@/lib/api';

// Only used in names that are all in capitals. A short word that isn't here could be an
// abbreviation, such as STI or ABE, so it stays as it is.
const SHORT = new Set(
  (
    'ARTS ASIA AVID BATO BING CAM CAN CEBU CITY DAME DOÑA DR HOLY INC JOHN JUAN KING LADY MAIN MARY ' +
    'NIÑO OUR PAUL RUIZ SAN ST STA STO TAN TECH TING VIDA'
  ).split(' '),
);
const SMALL = new Set(['OF', 'THE', 'AND', 'FOR', 'IN', 'NG', 'DE']);
const LETTERS = /[A-Za-zÀ-ÿ]+/g;
/** Longer words than this are never abbreviations in CHED's list. */
const ABBREVIATION = 4;

const capital = (word: string) => word[0] + word.slice(1).toLowerCase();

/** Whether a name is in capitals as a whole, and not only its abbreviation, as in "AMA University". */
const isShouted = (name: string) => {
  const long = (name.match(LETTERS) ?? []).filter((word) => word.length > ABBREVIATION);
  return long.length > 0 && long.every((word) => word === word.toUpperCase());
};

/** The name of a school, easier to read than in CHED's list. */
export function schoolName(name: string) {
  const tidy = name
    .replace(/`/g, "'")
    .replace(/,(?=\S)/g, ', ')
    .replace(/(\S)- /g, '$1 - ');
  if (!isShouted(tidy)) return tidy;
  return tidy.replace(LETTERS, (word, at: number) => {
    // MARY'S
    if (word === 'S' && tidy[at - 1] === "'") return 's';
    if (at > 0 && SMALL.has(word)) return word.toLowerCase();
    if (word === 'LA' || word === 'LAS') return capital(word);
    return word.length > ABBREVIATION || SHORT.has(word) || SMALL.has(word) ? capital(word) : word;
  });
}

/**
 * The city and province. CHED's addresses can start with a street, and name a place twice: "Tarlac
 * City, Tarlac" says no more than "Tarlac City".
 */
export function schoolPlace({ address, region }: Pick<School, 'address' | 'region'>) {
  const [city, province] = address.trim().split(/\s*,\s*/).slice(-2);
  if (!city) return regionName(region);
  return !province || city.replace(/ City$/, '') === province ? city : `${city}, ${province}`;
}

/** "Region III (Central Luzon)" in two parts: the words people use, and the rest. */
export function regionParts(region: string): { name: string; rest?: string } {
  if (region.startsWith('National Capital Region')) return { name: 'Metro Manila', rest: 'NCR' };
  const [, first, second] = /^(.+) \((.+)\)$/.exec(region) ?? [];
  if (!first) return { name: region.replace(/ Region$/, '') };
  if (first.startsWith('Region ')) return { name: second, rest: first };
  return { name: first.replace(/ (Administrative|Autonomous) Region.*/, ''), rest: second };
}

export const regionName = (region: string) => regionParts(region).name;
