import { View } from 'react-native';

import { Text } from '@/components/text';
import type { CourseDetail } from '@/lib/api';
import type { Assessment, CourseMatch } from '@/lib/assessment';
import { courseName } from '@/lib/course-name';
import { useCourse, useFit } from '@/lib/data';

/** A course to compare, and how it fits the student according to `result`. */
export type Side = CourseDetail & { fit?: CourseMatch; result?: Assessment };

export function useSide(code: string) {
  const course = useCourse(code);
  return { ...course, code, ...useFit(code, course.data?.field) };
}

export const everyOne = (courses: Side[]) => (courses.length === 2 ? 'Both' : 'All three');

/** The name of a course above or beside a fact. Two can have the same title, and then the degree helps. */
export function Name({ course, among }: { course: Side; among: Side[] }) {
  const { title, degree } = courseName(course.name);
  const twin = among.some((other) => other !== course && courseName(other.name).title === title);
  return (
    <View accessible accessibilityLabel={course.name}>
      <Text kind="strong">{title}</Text>
      {twin && (
        <Text kind="small" tone="muted">
          {degree}
        </Text>
      )}
    </View>
  );
}
