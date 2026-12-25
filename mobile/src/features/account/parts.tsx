import { useEffect, type ComponentProps } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Field } from '@/components/input';
import { Problem } from '@/components/state';
import { Text } from '@/components/text';
import { Touch } from '@/components/touch';
import { radius, space } from '@/lib/theme';

/** The start of a login screen: what it is for, in a line or two. */
export function Intro({ step, title, text }: { step?: string; title: string; text: string }) {
  return (
    <View style={styles.intro}>
      {step && (
        <Text kind="small" tone="muted">
          {step}
        </Text>
      )}
      <Text kind="display">{title}</Text>
      <Text tone="muted">{text}</Text>
    </View>
  );
}

type SubmitProps = {
  form: { problem: string; busy: boolean };
  title: string;
  kind?: 'primary' | 'danger';
  onPress: () => void;
};

/** The button of a form, for the bottom of the screen, with anything that went wrong above it. */
export function Submit({ form, title, kind, onPress }: SubmitProps) {
  return (
    <View style={styles.submit}>
      {!!form.problem && <Problem message={form.problem} />}
      <Button title={title} kind={kind} busy={form.busy} onPress={onPress} />
    </View>
  );
}

type PromptProps = { text?: string; title: string; onPress: () => void; disabled?: boolean };

/** A quiet way to somewhere else, such as "New here? Create an account". */
export function Prompt({ text, title, onPress, disabled }: PromptProps) {
  return (
    <View style={styles.prompt}>
      {text && <Text tone="muted">{text}</Text>}
      <Touch
        accessibilityLabel={text ? `${text} ${title}` : title}
        disabled={disabled}
        onPress={onPress}
        corners={radius.s}
        style={styles.link}
        outer={!text && styles.alone}
      >
        <Text kind="strong" tone="green">
          {title}
        </Text>
      </Touch>
    </View>
  );
}

/** For choosing a password, with the rule in sight while they type. */
export function NewPassword({ error, ...props }: ComponentProps<typeof Field>) {
  return (
    <View style={styles.password}>
      <Field
        {...props}
        error={error}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        maxLength={128}
      />
      {!error && (
        <Text kind="small" tone="muted">
          At least 8 characters, with a number.
        </Text>
      )}
    </View>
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
  intro: { gap: space.xs },
  submit: { gap: space.s },
  prompt: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  link: { minHeight: 48, justifyContent: 'center', paddingHorizontal: space.s },
  alone: { marginLeft: -space.s },
  password: { gap: space.s },
});
