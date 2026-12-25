import { useEffect, type ComponentProps, type PropsWithChildren } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';

import { Button, Link } from '@/components/button';
import { Field, Form } from '@/components/input';
import { Logo } from '@/components/logo';
import { Problem } from '@/components/state';
import { Text } from '@/components/text';
import { colors, space } from '@/lib/theme';

/** The cap at the end of the green bar, on the screens before logging in. */
export function Cap() {
  return (
    <View style={styles.cap} aria-hidden>
      <Logo size={36} color={colors.white} needle={colors.green} />
    </View>
  );
}

type SendFormProps = PropsWithChildren<{
  form: { problem: string; busy: boolean };
  /** What the button says. */
  title: string;
  kind?: 'primary' | 'danger';
  /** Between the fields and the button, for a way out of an error. */
  way?: false | { text: string; title: string; onPress: () => void };
  onSend: () => void;
}>;

/** The fields in their box, with the button right under it, so both stay above the keyboard. */
export function SendForm({ form, title, kind, way, onSend, children }: SendFormProps) {
  return (
    <View style={styles.form}>
      <Form>{children}</Form>
      {way && <Prompt {...way} />}
      {!!form.problem && <Problem message={form.problem} />}
      <Button title={title} kind={kind} busy={form.busy} onPress={onSend} />
    </View>
  );
}

type PromptProps = { text: string; title: string; onPress: () => void };

/** A quiet way to somewhere else, such as "New here? Create account". */
export function Prompt({ text, title, onPress }: PromptProps) {
  return (
    <View style={styles.prompt}>
      <Text>{text}</Text>
      <Link title={title} label={`${text} ${title}`} onPress={onPress} />
    </View>
  );
}

/** For choosing a password, with the rule in sight while they type. */
export function NewPassword(props: ComponentProps<typeof Field>) {
  return (
    <Field
      help="At least 8 characters, with a number"
      {...props}
      secureTextEntry
      autoCapitalize="none"
      autoComplete="new-password"
      maxLength={128}
    />
  );
}

/** Android's own back button does this instead of leaving the screen, while `back` is given. */
export function useBackButton(back?: () => void) {
  useEffect(() => {
    if (!back) return;
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      back();
      return true;
    });
    return () => listener.remove();
  }, [back]);
}

const styles = StyleSheet.create({
  cap: { paddingRight: space.l },
  form: { gap: space.l },
  prompt: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space.xs },
});
