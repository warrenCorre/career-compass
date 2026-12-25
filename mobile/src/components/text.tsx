import { Platform, StyleSheet, Text as NativeText, type TextProps } from 'react-native';

import { colors, type } from '@/lib/theme';

const TONES = {
  ink: colors.ink,
  muted: colors.muted,
  green: colors.green,
  white: colors.white,
  gold: colors.gold,
  danger: colors.danger,
};

type Props = TextProps & { kind?: keyof typeof type; tone?: keyof typeof TONES; center?: boolean };

const isHeading = (kind: Props['kind']) => kind === 'display' || kind === 'title' || kind === 'heading';

/** All text in the app, in one of the sizes from the theme. */
export function Text({ kind = 'body', tone = 'ink', center, style, ...props }: Props) {
  return (
    <NativeText
      accessibilityRole={isHeading(kind) ? 'header' : undefined}
      {...props}
      style={[type[kind], { color: TONES[tone] }, center && styles.center, style]}
    />
  );
}

/** An amount in pesos. The app's font has no peso sign, so the phone's own font shows it. */
export function Peso({ amount }: { amount: number }) {
  return (
    <>
      <NativeText style={styles.sign}>₱</NativeText>
      {String(amount).replace(/\B(?=(\d{3})+$)/g, ',')}
    </>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: 'center' },
  sign: { fontFamily: Platform.select({ ios: 'System', default: 'sans-serif' }), fontWeight: '700' },
});
