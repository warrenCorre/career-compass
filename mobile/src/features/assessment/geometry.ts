import { edge } from '@/lib/theme';

/** The bar with the counter, and the progress line under it. */
export const HEADER = 60;

/** The space for the smallest phones and for tall ones, and the height of an answer on each. */
const SHORT = { space: 532, row: 60 };
const TALL = { space: 768, row: 78 };

/** Around "How much is this like you?", under a question. With large letters it takes two lines. */
const under = (scale: number) => 48 + 23 * scale * (scale > 1.5 ? 2 : 1);
/** Above a question, and above and below the five answers. */
const AROUND = 12 + 16;

/** How wide the longest answer is at normal text size, and what else is on its line. */
const LONGEST = 163;
const BESIDE = 70;

/** How wide a letter of the heading font is, as a share of its size. */
const LETTER = 0.53;

export type Phone = {
  width: number;
  /** Under the header, down to where the phone's own bar starts. */
  space: number;
  /** The phone's text size. 1 is normal. */
  scale: number;
};

export type Sizes = {
  /** The height of one answer. */
  row: number;
  /** Of the dial. 0 when the answers need its place, and then they are a plain list. */
  radius: number;
};

export function sizesFor({ width, space, scale }: Phone): Sizes {
  const share = Math.min(1, Math.max(0, (space - SHORT.space) / (TALL.space - SHORT.space)));
  const row = Math.round(SHORT.row + share * (TALL.row - SHORT.row));
  const radius = Math.min(Math.round(row * 2.03), Math.floor(width - BESIDE - LONGEST * scale));
  return { row: Math.max(row, Math.round(24 * scale + 20)), radius: radius < 56 ? 0 : radius };
}

/** Keeps the last two words together when they are short, so that "it." isn't on a line of its own. */
export const tidyEnd = (text: string) =>
  text.replace(/(\S+) (\S+)$/, (end) => (end.length <= 16 ? end.replace(' ', '\u00a0') : end));

function countLines(text: string, letters: number) {
  let lines = 1;
  let used = 0;
  for (const word of text.split(' ')) {
    if (used && used + word.length > letters) {
      lines += 1;
      used = 0;
    }
    used += word.length + 1;
  }
  return lines;
}

/** The same size for every question, and only a smaller one when a long question wouldn't fit. */
export function questionSize(text: string, phone: Phone) {
  const { row } = sizesFor({ ...phone, scale: 1 });
  const grows = Math.min(phone.scale, 1.4);
  const room = phone.space - 5 * sizesFor(phone).row - AROUND - under(phone.scale);
  const fits = (size: number) =>
    countLines(text, (phone.width - 2 * edge) / (size * grows * LETTER)) * size * 1.13 * grows <= room;
  let size = Math.round(29 + ((row - SHORT.row) / (TALL.row - SHORT.row)) * 11);
  while (size > 22 && !fits(size)) size -= 1;
  return { fontSize: size, lineHeight: Math.round(size * 1.13) };
}

/** How far the middle of an answer is above the middle of the dial. The first answer is 0. */
const above = (index: number, { row }: Sizes) => (2 - index) * row;

/** How far the dial reaches from the side of the screen, at a height above its middle. */
const reach = (radius: number, y: number) => Math.sqrt(Math.max(0, radius * radius - y * y));

/** Where the needle points for an answer, in degrees above level. */
export function angleOf(index: number, sizes: Sizes) {
  const y = above(index, sizes);
  const x = reach(sizes.radius, Math.min(Math.abs(y), sizes.radius * 0.97));
  return (Math.atan2(y, x) * 180) / Math.PI;
}

/** Where the words of an answer start, and the line under it. They follow the side of the dial. */
export function startsOf(index: number, sizes: Sizes) {
  if (!sizes.radius) return { text: edge, line: edge };
  const y = above(index, sizes);
  return {
    text: Math.max(reach(sizes.radius, y), 40) + 22,
    line: reach(sizes.radius, y - sizes.row / 2) + 12,
  };
}
