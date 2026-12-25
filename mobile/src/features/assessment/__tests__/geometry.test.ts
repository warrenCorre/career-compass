import { angleOf, questionSize, sizesFor, startsOf } from '../geometry';

const tall = { width: 412, space: 768, scale: 1 };
const short = { width: 360, space: 532, scale: 1 };

test('the dial has the sizes of the design on a tall and on a short phone', () => {
  expect(sizesFor(tall)).toEqual({ row: 78, radius: 158 });
  expect(sizesFor(short)).toEqual({ row: 60, radius: 122 });
  expect(questionSize('I like to cook.', tall)).toEqual({ fontSize: 40, lineHeight: 45 });
  expect(questionSize('I like to cook.', short)).toEqual({ fontSize: 29, lineHeight: 33 });
});

test('the needle points at the answers from top to bottom, and is level at the middle one', () => {
  const angles = [0, 1, 2, 3, 4].map((i) => angleOf(i, sizesFor(tall)));
  expect(angles[2]).toBe(0);
  expect(angles).toEqual([...angles].sort((a, b) => b - a));
  expect(angles[0]).toBeCloseTo(-angles[4]);
});

test.each([1, 1.15, 1.3, 1.5, 2])('answers keep their room beside the dial at text size %d', (scale) => {
  for (const phone of [tall, short, { ...short, width: 320 }]) {
    const sizes = sizesFor({ ...phone, scale });
    // "Somewhat like me" starts furthest to the right, and is one of the longest.
    const needed = startsOf(2, sizes).text + 163 * scale + 24 + 22;
    if (sizes.radius) expect(needed).toBeLessThanOrEqual(phone.width);
    expect(sizes.row).toBeGreaterThanOrEqual(48);
  }
});
