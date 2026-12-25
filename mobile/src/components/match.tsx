import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { IconButton } from '@/components/button';
import { Dial } from '@/components/dial';
import { Row } from '@/components/list';
import { Text } from '@/components/text';
import type { SavedCourse } from '@/lib/api';
import { LEVELS, type CourseMatch } from '@/lib/assessment';
import { courseName, nameSize } from '@/lib/course-name';
import { toggleSaved, useSaved } from '@/lib/data';
import { openCourse } from '@/lib/links';
import { beside, edge, fonts, space } from '@/lib/theme';

export type Reason = CourseMatch['reasons'][number];

type CourseLineProps = {
  name: string;
  level?: CourseMatch['level'];
  /** Its place in the student's results. */
  rank?: number;
};

/** A course in a list: what sets it apart in bold, then how well it fits and the degree. */
export function CourseLine({ name, level, rank }: CourseLineProps) {
  const { title, degree } = courseName(name);
  return (
    <View style={styles.name}>
      <Text kind="strong">{rank ? `${rank}. ${title}` : title}</Text>
      <Text kind="small" tone="muted">
        {level && (
          <Text kind="small" style={styles.level}>
            {LEVELS[level]}.{' '}
          </Text>
        )}
        {degree}
      </Text>
    </View>
  );
}

type BigNameProps = {
  name: string;
  /** The largest it may be. It gets smaller for long words and long names. */
  size?: number;
  tone?: 'ink' | 'white';
  /** The room it has, when that is less than the width of the screen. */
  width?: number;
  /** Before the degree, such as "Tala, your best match is". */
  before?: string;
};

const SIZES = [64, 52, 44, 36, 32, 28, 24, 20];

/** A course name as the largest thing on a screen, with its degree above it. */
export function BigName({ name, size = 52, tone = 'white', width, before }: BigNameProps) {
  const { width: screen, fontScale } = useWindowDimensions();
  const { lead, big } = courseName(name);
  const grown = Math.min(fontScale, 1.2);
  const room = (width ?? screen - 2 * edge) / grown;
  const fontSize = nameSize(big, room, SIZES.filter((one) => one <= size));
  return (
    <View accessible accessibilityRole="header" accessibilityLabel={[before, name].filter(Boolean).join(' ')}>
      <Text tone={tone}>
        {before && `${before}\n`}
        {lead}
      </Text>
      <Text
        tone={tone}
        maxFontSizeMultiplier={1.2}
        style={{ fontFamily: fonts.slab, fontSize, lineHeight: Math.round(fontSize * 1.08) + 1 }}
      >
        {big}
      </Text>
    </View>
  );
}

/** Why a course fits, in one line. What to watch out for has a small dial that points down. */
export function ReasonLine({ reason, tone = 'ink' }: { reason: Reason; tone?: 'ink' | 'white' }) {
  return (
    <View style={styles.reason}>
      {reason.kind === 'watch' && (
        <View style={styles.watch}>
          <Dial points="watch" radius={18} onGreen={tone === 'white'} />
        </View>
      )}
      <Text tone={tone}>{reason.text}</Text>
    </View>
  );
}

/** Saves a course or takes it off the list. Shown only once it is known whether it is saved. */
export function SaveButton({ course, dark }: { course: SavedCourse; dark?: boolean }) {
  const { data } = useSaved();
  if (!data) return null;
  const saved = data.some((c) => c.code === course.code);
  return (
    <IconButton
      icon={saved ? 'saved' : 'bookmark'}
      label={`${saved ? 'Saved' : 'Save'} ${course.name}`}
      selected={saved}
      dark={dark}
      onPress={() => toggleSaved({ code: course.code, name: course.name })}
    />
  );
}

/** One of the student's matches, in a `Group dials`. */
export function MatchRow({ match, rank }: { match: CourseMatch; rank?: number }) {
  return (
    <Row
      start={<Dial points={match.level} />}
      label={`${rank ? `${rank}. ` : ''}${match.name}. ${LEVELS[match.level]}.`}
      title={<CourseLine name={match.name} level={match.level} rank={rank} />}
      end={<SaveButton course={match} />}
      onPress={() => openCourse(match.code)}
    />
  );
}

const styles = StyleSheet.create({
  name: { gap: 1 },
  level: { fontFamily: fonts.semi },
  // It pulls the dial out to the side of the screen, where the dial of the course is.
  reason: { minHeight: 36, justifyContent: 'center', marginLeft: beside - edge, paddingVertical: space.xs },
  watch: { position: 'absolute', left: -beside, top: 0, bottom: 0, justifyContent: 'center' },
});
