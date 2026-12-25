import type { CourseMatch } from '@/lib/assessment';

export type Ranked = { match: CourseMatch; rank: number };

/** The matches under their fields. Fields and courses keep the order of the results. */
export function byField(matches: CourseMatch[]) {
  const fields: { field: string; courses: Ranked[] }[] = [];
  matches.forEach((match, i) => {
    const course = { match, rank: i + 1 };
    const group = fields.find(({ field }) => field === match.field);
    if (group) group.courses.push(course);
    else fields.push({ field: match.field, courses: [course] });
  });
  return fields;
}
