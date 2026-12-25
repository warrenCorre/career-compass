import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { ReasonLine, SaveButton } from '@/components/match';
import { Text } from '@/components/text';
import { Touch } from '@/components/touch';
import { RisingDial } from '@/features/results/rising-dial';
import { LEVELS, type Assessment, type CourseMatch } from '@/lib/assessment';
import { courseName, nameSize } from '@/lib/course-name';
import { openCourse } from '@/lib/links';
import { beside, edge, fonts, space } from '@/lib/theme';

const ICON = 48;
const GROWS = 1.2;

/** The best match: larger than the others, with everything that speaks for it and against it. */
export function Best({ match, result }: { match: CourseMatch; result: Assessment }) {
  const { width, fontScale } = useWindowDimensions();
  const { title, degree } = courseName(match.name);
  const name = `1. ${title}`;
  const room = (width - beside - ICON - space.s) / Math.min(fontScale, GROWS);
  const fontSize = nameSize(name, room, [32, 28, 24, 20]);
  const why = match.reasons.map((reason) => reason.text).join(' ');
  return (
    <View>
      <Touch
        accessibilityLabel={`${name}, ${degree}. ${LEVELS[match.level]}. ${why}`}
        onPress={() => openCourse(match.code)}
        style={styles.best}
      >
        <View style={styles.dial}>
          <RisingDial points={match.level} result={result} />
        </View>
        <View style={styles.name}>
          <Text
            maxFontSizeMultiplier={GROWS}
            style={{ fontFamily: fonts.slab, fontSize, lineHeight: Math.round(fontSize * 1.15) }}
          >
            {name}
          </Text>
          <Text kind="small" tone="muted">
            <Text kind="small" style={styles.level}>
              {LEVELS[match.level]}.{' '}
            </Text>
            {degree}
          </Text>
        </View>
        {match.reasons.map((reason) => (
          <ReasonLine key={reason.text} reason={reason} />
        ))}
      </Touch>
      {/* On top and not inside, because it is a button of its own. */}
      <View style={styles.save}>
        <SaveButton course={match} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  best: { paddingHorizontal: edge, paddingTop: space.l, paddingBottom: space.m },
  dial: { position: 'absolute', left: 0, top: space.m },
  name: { minHeight: 60, marginLeft: beside - edge, marginRight: ICON - space.m, marginBottom: space.xs },
  level: { fontFamily: fonts.semi },
  save: { position: 'absolute', top: space.l, right: space.s },
});
