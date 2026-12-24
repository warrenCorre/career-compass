import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useState } from 'react';
import {
  ActivityIndicator,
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
  kind?: 'primary' | 'light' | 'outline';
  busy?: boolean;
  disabled?: boolean;
};

export function Button({ title, onPress, kind = 'primary', busy = false, disabled = false }: ButtonProps) {
  const text = kind === 'primary' ? colors.white : colors.green;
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

type FieldProps = TextInputProps & { label: string; error?: string };

export function Field({ label, error, secureTextEntry, style, ...props }: FieldProps) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.box, focused && styles.boxFocused, !!error && styles.boxError]}>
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

/** What a screen shows until its data is there. */
export function Loading({ error, retry }: { error?: string; retry: () => void }) {
  if (!error) return <ActivityIndicator color={colors.green} size="large" style={styles.loading} />;
  return (
    <View style={styles.failed}>
      <Problem message={error} />
      <Button title="Try again" kind="outline" onPress={retry} />
    </View>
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
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  primary: { backgroundColor: colors.green },
  light: { backgroundColor: colors.white },
  outline: { borderWidth: 1.5, borderColor: colors.green },
  pressed: { opacity: 0.75 },
  off: { opacity: 0.4 },
  buttonText: { fontFamily: fonts.bold, fontSize: 17 },
  field: { gap: 6 },
  label: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  boxFocused: { borderColor: colors.green },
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
  problem: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 22, color: colors.danger },
  loading: { marginVertical: 48 },
  failed: { gap: 16, paddingVertical: 32 },
});
