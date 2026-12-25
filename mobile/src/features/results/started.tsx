import { StyleSheet, View } from 'react-native';

import { Dial } from '@/components/dial';
import { Row } from '@/components/list';
import { CourseLine } from '@/components/match';
import { Text } from '@/components/text';
import { LEVELS, type Assessment } from '@/lib/assessment';
import { useCategories, useFit } from '@/lib/data';
import { openCourse } from '@/lib/links';
import { edge } from '@/lib/theme';

type Props = { code: string; result: Assessment };

/** Answers "does this course fit me?" for the course that made them take the assessment. */
export function Started({ code, result }: Props) {
  const field = useCategories().data?.find(({ courses }) => courses.some((c) => c.code === code));
  const course = field?.courses.find((c) => c.code === code);
  const { fit } = useFit(code, field?.name);
  if (!course || !field || result.matches[0]?.code === code) return null;

  const covered = result.fields.includes(field.name);
  const level = covered ? fit?.level : undefined;
  const other = covered ? undefined : `Your answers pointed to other fields than ${field.name}.`;
  return (
    <View style={styles.wide}>
      <Row
        start={level && <Dial points={level} />}
        label={`You started from ${course.name}. ${level ? `${LEVELS[level]}.` : (other ?? '')}`}
        title={
          <>
            <Text kind="small">You started from</Text>
            <CourseLine name={course.name} level={level} />
          </>
        }
        detail={other}
        onPress={() => openCourse(code)}
      />
    </View>
  );
}

const styles = StyleSheet.create({ wide: { marginHorizontal: -edge } });
