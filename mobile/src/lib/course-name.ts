const DEGREE = "Bachelor's degree";

/**
 * A course name in parts, so that what sets a course apart can be large and the degree small.
 *
 * - `title` and `degree` are for lists: "Nursing" with "Bachelor of Science" under it.
 * - `lead` and `big` are for large names: "Bachelor of Science in" with "Nursing" under it.
 */
export function courseName(name: string) {
  const [course, major] = name.split(' major in ');
  const [, degree, subject = course] = /^(Bachelor of (?:Science|Arts)) in (.+)$/.exec(course) ?? [];
  const field = subject.replace(/^Bachelor of /, '');
  if (major) {
    // "Science" alone would look like a course of its own.
    const teaching = field === 'Secondary Education';
    return {
      title: teaching ? `${field}: ${major}` : major,
      degree: teaching ? DEGREE : `BS ${field}`,
      lead: `${course} major in`,
      big: major,
    };
  }
  return { title: field, degree: degree ?? DEGREE, lead: degree ? `${degree} in` : 'Bachelor of', big: field };
}

/** How wide a letter of the heading font is, as a share of its size. Measured on "Management", the widest. */
const LETTER = 0.64;

/** The largest size where the longest word fits on a line, and the whole name on two or three. */
export function nameSize(name: string, width: number, sizes: number[]) {
  const longest = Math.max(...name.split(/[\s-]+/).map((word) => word.length));
  const fits = (size: number) => {
    const letters = width / (size * LETTER);
    return longest <= letters && Math.ceil((name.length * 1.1) / letters) <= (size > 40 ? 2 : 3);
  };
  return sizes.find(fits) ?? sizes[sizes.length - 1];
}
