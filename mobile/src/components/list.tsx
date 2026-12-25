import { Children, type PropsWithChildren, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Icon } from '@/components/icon';
import { Photo } from '@/components/photo';
import { Text } from '@/components/text';
import { Touch } from '@/components/touch';
import { colors, radius, space } from '@/lib/theme';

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
        {action && (
          <Touch
            accessibilityLabel={`${action.title}, ${title}`}
            onPress={action.onPress}
            corners={radius.full}
            hitSlop={6}
            style={styles.action}
            outer={styles.actionPlace}
          >
            <Text kind="strong" tone="green">
              {action.title}
            </Text>
          </Touch>
        )}
      </View>
      {children}
    </View>
  );
}

type PanelProps = PropsWithChildren<{
  look?: 'white' | 'soft' | 'gold' | 'green';
  onPress?: () => void;
  label?: string;
  style?: StyleProp<ViewStyle>;
}>;

/** A filled block with rounded corners. Give it `onPress` only when all of it opens one thing. */
export function Panel({ look = 'white', onPress, label, style, children }: PanelProps) {
  if (!onPress) return <View style={[styles.panel, styles[look], styles.pad, style]}>{children}</View>;
  return (
    <Touch
      accessibilityLabel={label}
      onPress={onPress}
      corners={radius.m}
      dark={look === 'green'}
      style={[styles.pad, style]}
      outer={styles[look]}
    >
      {children}
    </Touch>
  );
}

/** Rows that belong together, on one white block with lines between them. */
export function Group({ children }: PropsWithChildren) {
  const rows = Children.toArray(children);
  return (
    <View style={[styles.panel, styles.white]}>
      {rows.map((row, i) => (
        <View key={i}>
          {i > 0 && <View style={styles.divider} />}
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
  /** Shows the photo of this field at the start. */
  photo?: string;
  /** In place of the arrow. It can be tapped on its own. */
  end?: ReactNode;
  tone?: 'ink' | 'danger';
  label?: string;
  onPress: () => void;
};

/** One line in a group that opens something. */
export function Row({ title, detail, icon, photo, end, tone = 'ink', label, onPress }: RowProps) {
  return (
    <View style={styles.line}>
      <Touch accessibilityLabel={label} onPress={onPress} style={styles.row} outer={styles.grow}>
        {photo && <Photo field={photo} style={styles.thumb} />}
        {icon && <Icon name={icon} size={24} color={tone === 'danger' ? colors.danger : colors.green} />}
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
        {!end && <Icon name="chevron" size={22} color={colors.muted} />}
      </Touch>
      {end && <View style={styles.end}>{end}</View>}
    </View>
  );
}

export function Point({ text }: { text: string }) {
  return (
    <View style={styles.point}>
      <View style={styles.dot} />
      <Text style={styles.grow}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.m },
  sectionTop: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  grow: { flex: 1 },
  action: { minHeight: 36, justifyContent: 'center', paddingHorizontal: space.m },
  actionPlace: { marginVertical: -6, marginRight: -space.m },
  panel: { borderRadius: radius.m, overflow: 'hidden' },
  pad: { padding: space.l },
  white: { backgroundColor: colors.white },
  soft: { backgroundColor: colors.greenSoft },
  gold: { backgroundColor: colors.goldSoft },
  green: { backgroundColor: colors.green },
  divider: { height: 1, marginHorizontal: space.l, backgroundColor: colors.line },
  line: { flexDirection: 'row' },
  end: { justifyContent: 'center', paddingRight: space.xs },
  row: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    paddingHorizontal: space.l,
    paddingVertical: space.m,
  },
  rowText: { flex: 1, gap: 2 },
  thumb: { width: 48, height: 48, borderRadius: radius.s },
  point: { flexDirection: 'row', gap: space.m },
  dot: { width: 6, height: 6, borderRadius: 3, marginTop: 9, backgroundColor: colors.green },
});
