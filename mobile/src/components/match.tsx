import { StyleSheet, View } from 'react-native';

import { IconButton } from '@/components/button';
import { Icon } from '@/components/icon';
import { Row } from '@/components/list';
import { Photo } from '@/components/photo';
import { Text } from '@/components/text';
import { Touch } from '@/components/touch';
import type { SavedCourse } from '@/lib/api';
import { LEVELS, type CourseMatch } from '@/lib/assessment';
import { toggleSaved, useSaved } from '@/lib/data';
import { openCourse } from '@/lib/links';
import { colors, radius, space } from '@/lib/theme';

type Reason = CourseMatch['reasons'][number];

const looks = {
  strong: { color: colors.greenDark, backgroundColor: colors.greenSoft },
  good: { color: colors.blue, backgroundColor: colors.blueSoft },
  possible: { color: colors.gold, backgroundColor: colors.goldSoft },
};

/** `short` leaves out the word "match", for narrow places that already say what it is about. */
export function Level({ level, short }: Pick<CourseMatch, 'level'> & { short?: boolean }) {
  return (
    <Text kind="caption" accessibilityLabel={LEVELS[level]} style={[styles.level, looks[level]]}>
      {short ? LEVELS[level].split(' ')[0] : LEVELS[level]}
    </Text>
  );
}

/** A course name with the degree in small letters, so that the part that differs stands out. */
export function CourseName({ name, size = 'strong' }: { name: string; size?: 'strong' | 'title' }) {
  const [, degree, subject] = /^(Bachelor of (?:Science|Arts)) in (.+)$/.exec(name) ?? [];
  return (
    <View accessible accessibilityLabel={name} accessibilityRole={size === 'title' ? 'header' : undefined}>
      {degree && (
        <Text kind="small" tone="muted">
          {degree} in
        </Text>
      )}
      <Text kind={size} accessibilityRole="none">
        {subject ?? name}
      </Text>
    </View>
  );
}

export function ReasonLine({ reason }: { reason: Reason }) {
  const watch = reason.kind === 'watch';
  return (
    <View style={styles.reason}>
      <View style={styles.reasonIcon}>
        <Icon name={watch ? 'info' : 'check'} size={18} color={watch ? colors.amber : colors.green} />
      </View>
      <Text kind="small" tone={watch ? 'ink' : 'muted'} style={styles.grow}>
        {reason.text}
      </Text>
    </View>
  );
}

/** The first reasons, never leaving out what a student should watch out for. */
export function pickReasons(reasons: Reason[], count: number) {
  const watch = reasons.find((reason) => reason.kind === 'watch');
  const first = reasons.filter((reason) => reason !== watch).slice(0, watch ? count - 1 : count);
  return watch ? [...first, watch] : first;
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
      color={dark ? colors.white : colors.green}
      dark={dark}
      onPress={() => toggleSaved({ code: course.code, name: course.name })}
    />
  );
}

/** The student's best match, with the photo of its field. All of it opens the course. */
export function BestMatch({ match, reasons = 2 }: { match: CourseMatch; reasons?: number }) {
  return (
    <View>
      <Touch
        accessibilityLabel={`Your best match: ${match.name}. ${LEVELS[match.level]}.`}
        onPress={() => openCourse(match.code)}
        corners={radius.m}
        outer={styles.best}
      >
        <Photo field={match.field} style={styles.photo} />
        <View style={styles.bestText}>
          <Level level={match.level} />
          <CourseName name={match.name} size="title" />
          {pickReasons(match.reasons, reasons).map((reason) => (
            <ReasonLine key={reason.text} reason={reason} />
          ))}
        </View>
      </Touch>
      <View style={styles.save}>
        <SaveButton course={match} />
      </View>
    </View>
  );
}

/** Another match, as a row in a group. */
export function MatchRow({ match }: { match: CourseMatch }) {
  return (
    <Row
      photo={match.field}
      label={`${match.name}. ${LEVELS[match.level]}.`}
      title={<CourseName name={match.name} />}
      detail={
        <View style={styles.rowDetail}>
          <Level level={match.level} />
        </View>
      }
      end={<SaveButton course={match} />}
      onPress={() => openCourse(match.code)}
    />
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  level: {
    alignSelf: 'flex-start',
    paddingHorizontal: space.m,
    paddingVertical: space.xs,
    borderRadius: radius.s,
    overflow: 'hidden',
  },
  reason: { flexDirection: 'row', gap: space.s },
  reasonIcon: { paddingTop: 1 },
  best: { backgroundColor: colors.white },
  photo: { width: '100%', height: 128 },
  bestText: { gap: space.s, padding: space.l },
  save: {
    position: 'absolute',
    top: space.m,
    right: space.m,
    borderRadius: radius.full,
    backgroundColor: colors.white,
  },
  rowDetail: { marginTop: space.xs },
});
