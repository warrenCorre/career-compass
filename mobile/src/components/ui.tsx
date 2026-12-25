import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type TextProps,
} from 'react-native';

import { colors, fonts } from '@/lib/theme';

export function Heading({ style, ...props }: TextProps) {
  return <Text accessibilityRole="header" {...props} style={[styles.heading, style]} />;
}

export function Body({ style, ...props }: TextProps) {
  return <Text {...props} style={[styles.body, style]} />;
}

type ButtonProps = {
  title: string;
  onPress: () => void;
  kind?: 'primary' | 'light' | 'outline' | 'quiet' | 'danger' | 'text';
  busy?: boolean;
  disabled?: boolean;
};

export function Button({ title, onPress, kind = 'primary', busy = false, disabled = false }: ButtonProps) {
  const text =
    { primary: colors.white, danger: colors.danger, quiet: colors.muted }[kind as string] ?? colors.green;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ busy, disabled: busy || disabled }}
      disabled={busy || disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, styles[kind], pressed && styles.pressed, disabled && styles.off]}
    >
      {busy ? (
        <ActivityIndicator color={text} />
      ) : (
        <Text style={[styles.buttonText, { color: text }]}>{title}</Text>
      )}
    </Pressable>
  );
}

type FieldProps = TextInputProps & { label: string; error?: string; good?: string; icon?: string };

export function Field({ label, error, good, icon, secureTextEntry, style, ...props }: FieldProps) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.box, focused && styles.boxFocused, !!error && styles.boxError]}>
        {icon && (
          <View style={styles.fieldIcon}>
            <Icon name={icon} size={20} color={focused ? colors.green : colors.muted} />
          </View>
        )}
        <TextInput
          {...props}
          accessibilityLabel={error ? `${label}. ${error}` : label}
          secureTextEntry={secureTextEntry && hidden}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[styles.input, style]}
        />
        {secureTextEntry && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
            hitSlop={8}
            onPress={() => setHidden(!hidden)}
            style={styles.toggle}
          >
            <Text style={styles.toggleText}>{hidden ? 'Show' : 'Hide'}</Text>
          </Pressable>
        )}
      </View>
      {error && <Text style={styles.error}>{error}</Text>}
      {!error && good && (
        <Text accessibilityLiveRegion="polite" style={styles.good}>
          {good}
        </Text>
      )}
    </View>
  );
}

export function Problem({ message }: { message: string }) {
  return (
    <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.problem}>
      {message}
    </Text>
  );
}

type LoadingProps = { error?: string; retry: () => void; children?: ReactNode };

/** What a screen shows until its data is there: the shapes given to it, or a spinner. */
export function Loading({ error, retry, children }: LoadingProps) {
  if (!error && children) return children;
  if (!error) return <ActivityIndicator color={colors.green} size="large" style={styles.loading} />;
  return (
    <View style={styles.failed}>
      <Problem message={error} />
      <Button title="Try again" kind="outline" onPress={retry} />
    </View>
  );
}

/** A tappable line in a list. */
export function Row({ icon, title, detail, onPress }: RowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.rowIcon}>
        <Icon name={icon} size={24} color={colors.green} />
      </View>
      <View style={styles.rowText}>
        <Text style={styles.rowTitle}>{title}</Text>
        <Text style={styles.rowDetail}>{detail}</Text>
      </View>
      <Icon name="chevron" size={22} color={colors.muted} />
    </Pressable>
  );
}

type RowProps = { icon: string; title: string; detail: string; onPress: () => void };

export function Point({ text }: { text: string }) {
  return (
    <View style={styles.point}>
      <View style={styles.dot} />
      <Body style={styles.pointText}>{text}</Body>
    </View>
  );
}

/** Opens a page in the phone's browser. */
export function LinkOut({ title, url }: { title: string; url: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <Pressable
      accessibilityRole="link"
      hitSlop={8}
      onPress={() => Linking.openURL(url).catch(() => setFailed(true))}
      style={({ pressed }) => [styles.link, pressed && styles.pressed]}
    >
      <Text style={styles.linkText}>{failed ? `Couldn't open ${url}` : title}</Text>
      <Icon name="open" size={18} color={colors.green} />
    </Pressable>
  );
}

const icons = {
  ComputerDesktopIcon: { ios: 'desktopcomputer', android: 'computer', web: 'computer' },
  HeartIcon: { ios: 'heart', android: 'favorite', web: 'favorite' },
  AcademicCapIcon: { ios: 'graduationcap', android: 'school', web: 'school' },
  WrenchScrewdriverIcon: {
    ios: 'wrench.and.screwdriver',
    android: 'construction',
    web: 'construction',
  },
  PaintBrushIcon: { ios: 'paintpalette', android: 'palette', web: 'palette' },
  UserGroupIcon: { ios: 'person.3', android: 'groups', web: 'groups' },
  BuildingOfficeIcon: { ios: 'building.2', android: 'hotel', web: 'hotel' },
  ChartBarIcon: { ios: 'chart.bar', android: 'bar_chart', web: 'bar_chart' },
  chevron: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  check: { ios: 'checkmark', android: 'check', web: 'check' },
  info: { ios: 'info.circle', android: 'info', web: 'info' },
  open: { ios: 'arrow.up.right.square', android: 'open_in_new', web: 'open_in_new' },
  school: { ios: 'building.columns', android: 'account_balance', web: 'account_balance' },
  money: { ios: 'banknote', android: 'payments', web: 'payments' },
  bookmark: { ios: 'bookmark', android: 'bookmark', web: 'bookmark' },
  dashboard: { ios: 'square.grid.2x2', android: 'dashboard', web: 'dashboard' },
  courses: { ios: 'book', android: 'menu_book', web: 'menu_book' },
  results: { ios: 'chart.bar', android: 'bar_chart', web: 'bar_chart' },
  compass: { ios: 'safari', android: 'explore', web: 'explore' },
  trophy: { ios: 'trophy', android: 'trophy', web: 'trophy' },
  work: { ios: 'briefcase', android: 'work', web: 'work' },
  history: { ios: 'clock', android: 'schedule', web: 'schedule' },
  star: { ios: 'star', android: 'star', web: 'star' },
  lock: { ios: 'lock', android: 'lock', web: 'lock' },
  arrow: { ios: 'arrow.right', android: 'arrow_forward', web: 'arrow_forward' },
  person: { ios: 'person', android: 'person', web: 'person' },
} satisfies Record<string, SymbolViewProps['name']>;

/** `name` is an icon name from the API, or one of the app's own. */
export function Icon({ name, size, color }: { name: string; size: number; color: string }) {
  const symbol = icons[name as keyof typeof icons] ?? icons.AcademicCapIcon;
  return <SymbolView name={symbol} size={size} tintColor={color} />;
}

const styles = StyleSheet.create({
  heading: { fontFamily: fonts.heading, fontSize: 30, lineHeight: 36, color: colors.ink },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: colors.muted },
  button: {
    minHeight: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  primary: { backgroundColor: colors.green },
  light: { backgroundColor: colors.white },
  outline: { borderWidth: 1.5, borderColor: colors.green, backgroundColor: colors.white },
  quiet: { borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.white },
  text: {},
  danger: { borderWidth: 1.5, borderColor: colors.danger, backgroundColor: colors.white },
  pressed: { opacity: 0.75 },
  off: { opacity: 0.4 },
  buttonText: { fontFamily: fonts.bold, fontSize: 17 },
  field: { gap: 6 },
  label: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 54,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.soft,
  },
  fieldIcon: { paddingLeft: 16 },
  boxFocused: { borderColor: colors.green, backgroundColor: colors.white },
  boxError: { borderColor: colors.danger },
  input: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: fonts.body,
    fontSize: 16,
    color: colors.ink,
    outlineWidth: 0,
  },
  toggle: { paddingHorizontal: 14, paddingVertical: 8 },
  toggleText: { fontFamily: fonts.bold, fontSize: 14, color: colors.green },
  error: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.danger },
  good: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.green },
  problem: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 22, color: colors.danger },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12 },
  rowIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.greenSoft,
  },
  rowText: { flex: 1, gap: 2 },
  rowTitle: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22, color: colors.ink },
  rowDetail: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted },
  point: { flexDirection: 'row', gap: 10 },
  dot: { width: 6, height: 6, borderRadius: 3, marginTop: 9, backgroundColor: colors.green },
  pointText: { flex: 1, color: colors.ink },
  link: { flexDirection: 'row', alignSelf: 'flex-start', alignItems: 'center', gap: 6, paddingVertical: 4 },
  linkText: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 15, color: colors.green },
  loading: { marginVertical: 48 },
  failed: { gap: 16, paddingVertical: 32 },
});
