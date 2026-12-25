import { StyleSheet, Text as NativeText, type TextProps } from 'react-native';

import { colors, fonts, type } from '@/lib/theme';

const TONES = { ink: colors.ink, muted: colors.muted, white: colors.white, danger: colors.danger };

type Props = TextProps & { kind?: keyof typeof type; tone?: keyof typeof TONES; center?: boolean };

const isHeading = (kind: Props['kind']) => kind === 'display' || kind === 'title' || kind === 'heading';

/** All text in the app, in one of the sizes from the theme. */
export function Text({ kind = 'body', tone = 'ink', center, style, ...props }: Props) {
  return (
    <NativeText
      accessibilityRole={isHeading(kind) ? 'header' : undefined}
      // Large words grow less with the phone's text size, or they no longer fit on a line.
      maxFontSizeMultiplier={isHeading(kind) ? 1.4 : undefined}
      {...props}
      style={[type[kind], { color: TONES[tone] }, center && styles.center, style]}
    />
  );
}

/** An amount in pesos. The body font has no peso sign, and the heading font does. */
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
  sign: { fontFamily: fonts.slab },
});
