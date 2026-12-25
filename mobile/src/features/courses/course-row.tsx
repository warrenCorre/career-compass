import { StyleSheet, View } from 'react-native';

import { Row } from '@/components/list';
import { CourseLine } from '@/components/match';
import { Text } from '@/components/text';
import { knownCode, type Listed } from '@/features/courses/search';
import { openCourse } from '@/lib/links';
import { space } from '@/lib/theme';

/** A course in a list, with the code that schools use for it. `field` is said when the list mixes them. */
export function CourseRow({ code, name, field }: Listed) {
  const short = knownCode(code);
  return (
    <Row
      label={[name, short, field].filter(Boolean).join(', ')}
      title={
        <View style={styles.line}>
          <View style={styles.name}>
            <CourseLine name={name} />
            {field && (
              <Text kind="small" tone="muted">
                {field}
              </Text>
            )}
          </View>
          {short && (
            <Text kind="small" tone="muted" maxFontSizeMultiplier={1.3}>
              {short}
            </Text>
          )}
        </View>
      }
      onPress={() => openCourse(code)}
    />
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  name: { flex: 1 },
});
