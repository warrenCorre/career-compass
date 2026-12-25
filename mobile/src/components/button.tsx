import { useState } from 'react';
import { ActivityIndicator, Linking, StyleSheet } from 'react-native';

import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { Touch } from '@/components/touch';
import { colors, radius, space } from '@/lib/theme';

type ButtonProps = {
  title: string;
  onPress: () => void;
  /** One `primary` button on a screen. */
  kind?: 'primary' | 'white' | 'outline' | 'danger' | 'text';
  icon?: string;
  busy?: boolean;
  disabled?: boolean;
};

export function Button({ title, onPress, kind = 'primary', icon, busy = false, disabled = false }: ButtonProps) {
  const tone = kind === 'primary' ? 'white' : kind === 'danger' ? 'danger' : 'green';
  return (
    <Touch
      accessibilityLabel={title}
      accessibilityState={{ busy, disabled: busy || disabled }}
      disabled={busy || disabled}
      onPress={onPress}
      corners={radius.full}
      dark={kind === 'primary'}
      style={[styles.button, styles[kind]]}
      outer={disabled && styles.off}
    >
      {busy ? (
        <ActivityIndicator color={colors[tone]} />
      ) : (
        <>
          {icon && <Icon name={icon} size={20} color={colors[tone]} />}
          <Text kind="strong" tone={tone} center style={styles.title}>
            {title}
          </Text>
        </>
      )}
    </Touch>
  );
}

type IconButtonProps = {
  icon: string;
  /** Says what it does, for people who can't see the icon. */
  label: string;
  onPress: () => void;
  color?: string;
  dark?: boolean;
  selected?: boolean;
};

export function IconButton({ icon, label, onPress, color = colors.ink, dark, selected }: IconButtonProps) {
  return (
    <Touch
      accessibilityLabel={label}
      accessibilityState={selected === undefined ? undefined : { selected }}
      onPress={onPress}
      corners={radius.full}
      dark={dark}
      style={styles.icon}
    >
      <Icon name={icon} size={24} color={color} />
    </Touch>
  );
}

/** Opens a page in the phone's browser. */
export function LinkOut({ title, url }: { title: string; url: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <Touch
      accessibilityRole="link"
      onPress={() => Linking.openURL(url).catch(() => setFailed(true))}
      corners={radius.s}
      style={styles.link}
      outer={styles.start}
    >
      <Text kind="strong" tone="green" style={styles.title}>
        {failed ? `Couldn't open ${url}` : title}
      </Text>
      <Icon name="open" size={18} color={colors.green} />
    </Touch>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.s,
    paddingHorizontal: space.xl,
    paddingVertical: space.m,
    borderRadius: radius.full,
  },
  primary: { backgroundColor: colors.green },
  white: { backgroundColor: colors.white },
  outline: { borderWidth: 1.5, borderColor: colors.green },
  danger: { borderWidth: 1.5, borderColor: colors.danger },
  text: {},
  off: { opacity: 0.4 },
  title: { flexShrink: 1 },
  icon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  link: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: space.s },
  start: { alignSelf: 'flex-start' },
});
