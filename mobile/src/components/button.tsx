import { useState } from 'react';
import { ActivityIndicator, Linking, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { Touch } from '@/components/touch';
import { colors, corner, fonts, space } from '@/lib/theme';

type ButtonProps = {
  title: string;
  onPress: () => void;
  /** One `primary` button on a screen, or `white` when it is on green. `link` is for lesser things. */
  kind?: 'primary' | 'white' | 'outline' | 'danger' | 'link';
  icon?: string;
  busy?: boolean;
  disabled?: boolean;
};

const INK = { primary: 'white', white: 'ink', outline: 'ink', danger: 'danger', link: 'ink' } as const;

export function Button({ title, onPress, kind = 'primary', icon, busy = false, disabled = false }: ButtonProps) {
  const tone = INK[kind];
  return (
    <Touch
      accessibilityLabel={title}
      accessibilityState={{ busy, disabled: busy || disabled }}
      disabled={busy || disabled}
      onPress={onPress}
      corners={corner}
      dark={kind === 'primary'}
      style={[styles.button, styles[kind]]}
      outer={disabled && styles.off}
    >
      {busy ? (
        <ActivityIndicator color={colors[tone]} />
      ) : (
        icon && <Icon name={icon} size={22} color={colors[tone]} />
      )}
      <Text kind="strong" tone={tone} center style={[styles.title, kind === 'link' && styles.underlined]}>
        {title}
      </Text>
    </Touch>
  );
}

type IconButtonProps = {
  icon: string;
  /** Says what it does, for people who can't see the icon. */
  label: string;
  onPress: () => void;
  color?: string;
  /** On green. */
  dark?: boolean;
  selected?: boolean;
};

export function IconButton({ icon, label, onPress, dark, color = dark ? colors.white : colors.ink, selected }: IconButtonProps) {
  return (
    <Touch
      accessibilityLabel={label}
      accessibilityState={selected === undefined ? undefined : { selected }}
      onPress={onPress}
      corners={24}
      dark={dark}
      style={styles.icon}
    >
      <Icon name={icon} color={color} />
    </Touch>
  );
}

type LinkProps = {
  title: string;
  label?: string;
  /** On green. */
  dark?: boolean;
  onPress: () => void;
};

/** A few underlined words that go somewhere, such as "See all" or "Log in". */
export function Link({ title, label, dark, onPress }: LinkProps) {
  return (
    <View style={styles.start}>
      <Touch
        accessibilityRole="link"
        accessibilityLabel={label ?? title}
        onPress={onPress}
        corners={corner}
        dark={dark}
        style={styles.link}
        outer={styles.linkRoom}
      >
        <Text tone={dark ? 'white' : 'ink'} style={styles.linkText}>
          {title}
        </Text>
      </Touch>
    </View>
  );
}

/** Opens a page in the phone's browser. */
export function LinkOut({ title, url }: { title: string; url: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <Touch
      accessibilityRole="link"
      onPress={() => Linking.openURL(url).catch(() => setFailed(true))}
      corners={corner}
      style={styles.link}
      outer={styles.start}
    >
      <Text style={[styles.linkText, styles.title]}>{failed ? `Couldn't open ${url}` : title}</Text>
      <Icon name="open" size={18} />
    </Touch>
  );
}

const underlined = { textDecorationLine: 'underline' } as const;

const styles = StyleSheet.create({
  button: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.s,
    paddingHorizontal: space.l,
    paddingVertical: space.m,
    borderRadius: corner,
  },
  primary: { backgroundColor: colors.green },
  white: { backgroundColor: colors.white },
  outline: { borderWidth: 1.5, borderColor: colors.outline },
  danger: { borderWidth: 1.5, borderColor: colors.danger },
  // `link` keeps the height of a button, so that it is as easy to hit.
  link: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: space.s },
  off: { opacity: 0.4 },
  title: { flexShrink: 1 },
  underlined,
  icon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  linkText: { fontFamily: fonts.semi, ...underlined },
  // Takes less room than it can be tapped in. In a box of its own, as Android ignores this in a row that wraps.
  linkRoom: { marginVertical: -space.s },
  start: { alignSelf: 'flex-start' },
});
