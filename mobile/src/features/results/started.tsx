import { Group, Row } from '@/components/list';
import { CourseName } from '@/components/match';
import { Text } from '@/components/text';
import { LEVELS, type Assessment } from '@/lib/assessment';
import { useCategories, useFit } from '@/lib/data';
import { openCourse } from '@/lib/links';

type Props = { code: string; result: Assessment };

/** Answers "does this course fit me?" for the course that made them take the assessment. */
export function Started({ code, result }: Props) {
  const field = useCategories().data?.find(({ courses }) => courses.some((c) => c.code === code));
  const course = field?.courses.find((c) => c.code === code);
  const { fit } = useFit(code, field?.name);
  if (!course || !field || result.matches[0]?.code === code) return null;

  const covered = result.fields.includes(field.name);
  const answer = !covered
    ? `Your answers pointed to other fields than ${field.name}.`
    : fit
      ? `${LEVELS[fit.level]}. Open it to see why.`
      : 'Open it to see how it fits you.';
  return (
    <Group>
      <Row
        photo={field.name}
        label={`You started from ${course.name}. ${answer}`}
        title={
          <>
            <Text kind="caption" tone="green">
              You started from
            </Text>
            <CourseName name={course.name} />
          </>
        }
        detail={answer}
        onPress={() => openCourse(code)}
      />
    </Group>
  );
}
