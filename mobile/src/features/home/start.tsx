import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { Button } from '@/components/button';
import { Text } from '@/components/text';
import { DialWords } from '@/features/home/dial-words';
import { startWords } from '@/features/home/start-words';
import { nameSize } from '@/lib/course-name';
import { useAssessment } from '@/lib/data';
import { openAssessment } from '@/lib/links';
import { edge, fonts, space } from '@/lib/theme';

/** The way into the assessment, as the green header of Home. The needle has no direction yet. */
export function Start({ name }: { name?: string }) {
  const { width } = useWindowDimensions();
  const assessment = useAssessment();
  const { before, big, title, text, button = assessment.label } = startWords(assessment, name);
  const fontSize = nameSize(big, width - 2 * edge, [44, 36, 32]);
  return (
    <View style={styles.start}>
      <View>
        <Text tone="white">{before}</Text>
        <Text
          accessibilityRole="header"
          tone="white"
          maxFontSizeMultiplier={1.2}
          style={{ fontFamily: fonts.slab, fontSize, lineHeight: Math.round(fontSize * 1.1) }}
        >
          {big}
        </Text>
      </View>
      <DialWords points="possible" title={title} text={text} />
      <Button title={button} kind="white" onPress={() => openAssessment()} />
    </View>
  );
}

const styles = StyleSheet.create({
  start: { gap: space.l, paddingTop: space.s, paddingBottom: space.xs },
});
