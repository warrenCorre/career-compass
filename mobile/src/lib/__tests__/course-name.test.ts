import { courseName, nameSize } from '@/lib/course-name';

describe('courseName', () => {
  it.each([
    ['Bachelor of Science in Nursing', 'Nursing', 'Bachelor of Science'],
    ['Bachelor of Arts in Film and Media Studies', 'Film and Media Studies', 'Bachelor of Arts'],
    ['Bachelor of Fine Arts', 'Fine Arts', "Bachelor's degree"],
    ['Bachelor of Secondary Education major in Science', 'Secondary Education: Science', "Bachelor's degree"],
    [
      'Bachelor of Science in Business Administration major in Financial Management',
      'Financial Management',
      'BS Business Administration',
    ],
  ])('shows %s as "%s" in a list', (name, title, degree) => {
    expect(courseName(name)).toMatchObject({ title, degree });
  });

  it('never loses a word of a large name', () => {
    for (const name of [
      'Bachelor of Science in Nursing',
      'Bachelor of Design',
      'Bachelor of Secondary Education major in MAPEH',
      'Bachelor of Science in Information Technology major in Multimedia',
    ]) {
      const { lead, big } = courseName(name);
      expect(`${lead} ${big}`).toBe(name);
    }
  });
});

describe('nameSize', () => {
  const sizes = [64, 52, 44, 36, 32, 28, 24];

  it('makes a short name large', () => {
    expect(nameSize('Nursing', 372, sizes)).toBe(64);
  });

  // The widths are measured in the font, as a share of its size.
  it.each([
    ['Tourism Management', 6.35],
    ['Entrepreneurship', 8.75],
  ])('never breaks a word of %s on a small phone', (name, longestWord) => {
    expect(nameSize(name, 320, sizes) * longestWord).toBeLessThanOrEqual(320);
  });
});
