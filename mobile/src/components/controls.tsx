import { useState, type PropsWithChildren, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { Touch } from '@/components/touch';
import { colors, corner, edge, fonts, space } from '@/lib/theme';

type ChipProps = {
  title: string;
  on?: boolean;
  /** One of several where only one can be on, one that can be on or off, or one that opens a sheet. */
  role?: 'radio' | 'checkbox' | 'button';
  icon?: string;
  disabled?: boolean;
  onPress: () => void;
};

/** A small box to filter a list with. */
export function Chip({ title, on = false, role = 'checkbox', icon, disabled, onPress }: ChipProps) {
  return (
    <Touch
      accessibilityRole={role}
      aria-checked={role === 'button' ? undefined : on}
      disabled={disabled}
      onPress={onPress}
      corners={corner}
      style={[styles.chip, on && styles.chipOn]}
      outer={disabled && styles.off}
    >
      {on && role !== 'button' && <Icon name="check" size={18} />}
      <Text kind="small" style={styles.chipText}>
        {title}
      </Text>
      {icon && <Icon name={icon} size={18} />}
    </Touch>
  );
}

type SegmentsProps<T extends string> = {
  options: { value: T; title: string }[];
  value: T;
  onChange: (value: T) => void;
};

/** Two or three views of the same screen, in the `top` of its green header. */
export function Segments<T extends string>({ options, value, onChange }: SegmentsProps<T>) {
  return (
    <View style={styles.segments} accessibilityRole="tablist">
      {options.map((option) => {
        const on = option.value === value;
        return (
          <Touch
            key={option.value}
            accessibilityRole="tab"
            aria-selected={on}
            onPress={() => onChange(option.value)}
            dark
            style={[styles.segment, on && styles.segmentOn]}
          >
            <Text tone="white" style={on ? styles.segmentTextOn : styles.segmentText}>
              {option.title}
            </Text>
          </Touch>
        );
      })}
    </View>
  );
}

type ExpandableProps = PropsWithChildren<{
  title: string;
  /** Always shown, under the title. */
  detail?: (open: boolean) => ReactNode;
}>;

/** A row in a group that opens in place to show more. */
export function Expandable({ title, detail, children }: ExpandableProps) {
  const [open, setOpen] = useState(false);
  return (
    <View>
      <Touch accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={styles.expander}>
        <View style={styles.expanderText}>
          <Text kind="strong">{title}</Text>
          {detail?.(open)}
        </View>
        <Icon name={open ? 'up' : 'down'} color={colors.muted} />
      </Touch>
      {open && <View style={styles.expanded}>{children}</View>}
    </View>
  );
}

type OptionProps = { title: string; detail?: string; on: boolean; onPress: () => void };

/** One choice in a sheet. */
export function Option({ title, detail, on, onPress }: OptionProps) {
  return (
    <Touch accessibilityRole="radio" aria-checked={on} onPress={onPress} style={[styles.option, on && styles.optionOn]}>
      <View style={styles.grow}>
        <Text kind={on ? 'strong' : 'body'}>{title}</Text>
        {detail && (
          <Text kind="small" tone="muted">
            {detail}
          </Text>
        )}
      </View>
      {on && <Icon name="check" />}
    </Touch>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1, gap: 2 },
  off: { opacity: 0.4 },
  chip: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.m,
    borderRadius: corner,
    borderWidth: 1,
    borderColor: colors.outline,
    backgroundColor: colors.white,
  },
  chipOn: { borderColor: colors.ink, backgroundColor: colors.tint },
  chipText: { fontFamily: fonts.semi },
  segments: { flexDirection: 'row', gap: space.xl },
  segment: { minHeight: 48, justifyContent: 'center', paddingTop: 4, borderBottomWidth: 4, borderBottomColor: 'transparent' },
  segmentOn: { borderBottomColor: colors.white },
  segmentText: { fontFamily: fonts.semi, fontSize: 17 },
  segmentTextOn: { fontFamily: fonts.bold, fontSize: 17 },
  expander: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    paddingHorizontal: edge,
    paddingVertical: space.m,
  },
  expanderText: { flex: 1, gap: space.xs },
  expanded: { gap: space.m, paddingHorizontal: edge, paddingBottom: space.l },
  option: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    paddingHorizontal: edge,
    paddingVertical: space.m,
  },
  optionOn: { backgroundColor: colors.tint },
});
