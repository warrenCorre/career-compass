import { useState, type PropsWithChildren, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeIn, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/button';
import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { Touch } from '@/components/touch';
import { colors, fonts, radius, space } from '@/lib/theme';

type ChipProps = {
  title: string;
  on?: boolean;
  /** One of several where only one can be on, one that can be on or off, or one that opens a sheet. */
  role?: 'radio' | 'checkbox' | 'button';
  icon?: string;
  onPress: () => void;
};

export function Chip({ title, on = false, role = 'checkbox', icon, onPress }: ChipProps) {
  const tone = on ? 'white' : 'ink';
  return (
    <Touch
      accessibilityRole={role}
      aria-checked={role === 'button' ? undefined : on}
      onPress={onPress}
      hitSlop={{ top: 4, bottom: 4 }}
      corners={radius.full}
      dark={on}
      style={[styles.chip, on && styles.chipOn]}
    >
      <Text kind="small" tone={tone} style={styles.chipText}>
        {title}
      </Text>
      {icon && <Icon name={icon} size={18} color={colors[tone]} />}
    </Touch>
  );
}

type SegmentsProps<T extends string> = {
  options: { value: T; title: string }[];
  value: T;
  onChange: (value: T) => void;
};

/** Two or three views of the same screen. */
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
            corners={radius.full}
            dark={on}
            style={styles.segment}
            outer={[styles.grow, on && styles.segmentOn]}
          >
            <Text kind="strong" tone={on ? 'white' : 'muted'} center>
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
  /** Always shown, under the title. Use `numberOfLines` to keep it short. */
  detail?: (open: boolean) => ReactNode;
}>;

/** A row that opens to show more. */
export function Expandable({ title, detail, children }: ExpandableProps) {
  const [open, setOpen] = useState(false);
  return (
    <View>
      <Touch
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={styles.expander}
      >
        <View style={styles.expanderText}>
          <Text kind="strong">{title}</Text>
          {detail?.(open)}
        </View>
        <Icon name={open ? 'up' : 'down'} size={24} color={colors.muted} />
      </Touch>
      {open && (
        <Animated.View entering={FadeIn.duration(200)} style={styles.expanded}>
          {children}
        </Animated.View>
      )}
    </View>
  );
}

type SheetProps = PropsWithChildren<{
  title: string;
  visible: boolean;
  onClose: () => void;
  /** Stays in view under a long list. */
  footer?: ReactNode;
}>;

/** Slides up over the screen, for one choice. Never open a sheet from a sheet. */
export function Sheet({ title, visible, onClose, footer, children }: SheetProps) {
  const { top, bottom } = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View style={[styles.sheetScreen, { paddingTop: top + space.xxl }]}>
        <Pressable accessible={false} onPress={onClose} style={styles.shade} />
        <Animated.View
          entering={SlideInDown.duration(280).easing(Easing.out(Easing.cubic))}
          style={styles.sheet}
          accessibilityViewIsModal
        >
          <View style={styles.sheetTop}>
            <Text kind="heading" style={styles.grow}>
              {title}
            </Text>
            <IconButton icon="close" label="Close" onPress={onClose} />
          </View>
          <ScrollView contentContainerStyle={{ paddingBottom: (footer ? 0 : bottom) + space.l }}>
            {children}
          </ScrollView>
          {footer && (
            <View style={[styles.sheetFooter, { paddingBottom: bottom + space.l }]}>{footer}</View>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
}

/** One choice in a sheet. */
export function Option({ title, on, onPress }: { title: string; on: boolean; onPress: () => void }) {
  return (
    <Touch accessibilityRole="radio" aria-checked={on} onPress={onPress} style={styles.option}>
      <Text kind={on ? 'strong' : 'body'} tone={on ? 'green' : 'ink'} style={styles.grow}>
        {title}
      </Text>
      {on && <Icon name="check" size={22} color={colors.green} />}
    </Touch>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  chip: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.m,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.outline,
    backgroundColor: colors.white,
  },
  chipOn: { borderColor: colors.green, backgroundColor: colors.green },
  chipText: { fontFamily: fonts.bold },
  segments: {
    flexDirection: 'row',
    padding: space.xs,
    borderRadius: radius.full,
    backgroundColor: colors.shape,
  },
  segment: { minHeight: 48, justifyContent: 'center', paddingHorizontal: space.s },
  segmentOn: { backgroundColor: colors.green },
  expander: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.m,
    padding: space.l,
  },
  expanderText: { flex: 1, gap: space.xs },
  expanded: { gap: space.m, paddingHorizontal: space.l, paddingBottom: space.l },
  sheetScreen: { flex: 1, justifyContent: 'flex-end' },
  shade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(17, 24, 39, 0.5)' },
  sheet: {
    flexShrink: 1,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: 'hidden',
    backgroundColor: colors.white,
  },
  sheetTop: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: space.xl,
    paddingRight: space.s,
    paddingTop: space.m,
    paddingBottom: space.xs,
  },
  sheetFooter: {
    paddingHorizontal: space.xl,
    paddingTop: space.m,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  option: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    paddingHorizontal: space.xl,
    paddingVertical: space.m,
  },
});
