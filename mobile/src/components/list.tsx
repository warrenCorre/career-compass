import { Children, type PropsWithChildren, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Link } from '@/components/button';
import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { Touch } from '@/components/touch';
import { beside, colors, edge, space } from '@/lib/theme';

type SectionProps = PropsWithChildren<{
  title: string;
  /** A way to the full list, such as "See all". */
  action?: { title: string; onPress: () => void };
}>;

/** A heading with what belongs to it. */
export function Section({ title, action, children }: SectionProps) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionTop}>
        <Text kind="heading" style={styles.grow}>
          {title}
        </Text>
        {action && <Link title={action.title} label={`${action.title}, ${title}`} onPress={action.onPress} />}
      </View>
      {children}
    </View>
  );
}

type GroupProps = PropsWithChildren<{
  /** The rows start with a dial, so the lines start where the text does. */
  dials?: boolean;
}>;

/** Rows from side to side, with lines between them. */
export function Group({ dials, children }: GroupProps) {
  const rows = Children.toArray(children);
  return (
    <View style={styles.group}>
      {rows.map((row, i) => (
        <View key={i}>
          {i > 0 && <View style={[styles.divider, dials && styles.dialDivider]} />}
          {row}
        </View>
      ))}
    </View>
  );
}

type RowProps = {
  title: ReactNode;
  detail?: ReactNode;
  icon?: string;
  /** At the very side of the screen, such as a dial. */
  start?: ReactNode;
  /** In place of the arrow. It can be tapped on its own. */
  end?: ReactNode;
  /** The arrow means that another page opens. Turn it off for anything else. */
  arrow?: boolean;
  tone?: 'ink' | 'danger';
  label?: string;
  onPress: () => void;
};

/** One line in a group that opens something. */
export function Row({ title, detail, icon, start, end, arrow = !end, tone = 'ink', label, onPress }: RowProps) {
  return (
    <View style={styles.line}>
      <Touch
        accessibilityLabel={label}
        onPress={onPress}
        style={[styles.row, start ? styles.startRow : undefined]}
        outer={styles.grow}
      >
        {start && <View style={styles.start}>{start}</View>}
        {icon && <Icon name={icon} color={colors[tone]} />}
        <View style={styles.rowText}>
          {typeof title === 'string' ? (
            <Text kind="strong" tone={tone}>
              {title}
            </Text>
          ) : (
            title
          )}
          {typeof detail === 'string' ? (
            <Text kind="small" tone="muted">
              {detail}
            </Text>
          ) : (
            detail
          )}
        </View>
        {arrow && <Icon name="chevron" size={22} color={colors.muted} />}
      </Touch>
      {end && <View style={styles.end}>{end}</View>}
    </View>
  );
}

/** One of a few short points, in plain words. */
export function Point({ text }: { text: string }) {
  return (
    <View style={styles.point}>
      <Text accessible={false}>–</Text>
      <Text style={styles.grow}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.s },
  sectionTop: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  grow: { flex: 1 },
  group: { marginHorizontal: -edge },
  divider: { height: 1, marginLeft: edge, backgroundColor: colors.line },
  dialDivider: { marginLeft: beside },
  line: { flexDirection: 'row' },
  end: { justifyContent: 'center', paddingRight: space.s },
  row: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    paddingLeft: edge,
    paddingRight: space.l,
    paddingVertical: space.s,
  },
  startRow: { minHeight: 72, gap: 0, paddingLeft: 0 },
  start: { width: beside },
  rowText: { flex: 1, gap: 2 },
  point: { flexDirection: 'row', gap: space.s },
});
