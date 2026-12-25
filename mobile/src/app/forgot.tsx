import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Field } from '@/components/input';
import { Screen } from '@/components/screen';
import { Text } from '@/components/text';
import { afterLogin, useFrom } from '@/features/account/from';
import { Intro, NewPassword, Prompt, Submit, useBackButton } from '@/features/account/parts';
import { useForm } from '@/features/account/use-form';
import { askForResetCode, logIn, resetPassword } from '@/lib/api';
import { goBack } from '@/lib/links';
import { notify } from '@/lib/notice';
import { space } from '@/lib/theme';
import { checkEmail, checkPassword } from '@/lib/validate';

export default function Forgot() {
  const from = useFrom();
  const { email: typed = '' } = useLocalSearchParams<{ email?: string }>();
  const form = useForm({ email: typed, code: '', new_password: '' });
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [sentAgain, setSentAgain] = useState(false);
  const email = form.values.email.trim();

  const toEmail = useCallback(() => setStep('email'), []);
  useBackButton(step === 'code' ? toEmail : undefined);

  if (step === 'email') {
    const toCode = () => {
      setSentAgain(false);
      setStep('code');
    };
    const emailIsFine = () => form.check({ email: checkEmail(email) });
    const sendCode = () => {
      if (!emailIsFine()) return;
      form.send(async () => {
        await askForResetCode(email);
        toCode();
      });
    };
    return (
      <Screen
        key="email"
        circles
        onBack={goBack}
      >
        <Stack.Screen options={{ gestureEnabled: true }} />
        <Intro
          title="Forgot your password?"
          text="Enter the email you signed up with, and we'll send you a 6-number code."
        />
        <View style={styles.fields}>
          <Field
            label="Email"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            keyboardType="email-address"
            maxLength={254}
            {...form.bind('email', sendCode)}
          />
          <Submit form={form} title="Send the code" onPress={sendCode} />
          <Prompt
            title="I already have a code"
            disabled={form.busy}
            onPress={() => emailIsFine() && toCode()}
          />
        </View>
      </Screen>
    );
  }

  const { code, new_password } = form.values;
  async function change() {
    await resetPassword({ email, code, new_password });
    try {
      await logIn({ identifier: email, password: new_password }, afterLogin(from));
    } catch {
      // The code is used up, so trying this screen again can't work.
      router.dismissTo({ pathname: '/login', params: { ...from, email } });
    }
    notify('Your password is changed.');
  }
  function submit() {
    const fine = form.check({
      code: /^[0-9]{6}$/.test(code) ? undefined : 'Enter the 6 numbers from the email.',
      new_password: checkPassword(new_password),
    });
    if (fine) form.send(change, (error) => (error.status === 400 ? 'code' : undefined));
  }
  return (
    <Screen
      key="code"
      circles
      onBack={toEmail}
    >
      <Stack.Screen options={{ gestureEnabled: false }} />
      <Intro
        title="Check your email"
        text={`If ${email} has an account, the code is in its inbox or spam folder. It works for 15 minutes.`}
      />
      <View style={styles.fields}>
        <Field
          label="Code"
          autoFocus
          keyboardType="number-pad"
          autoComplete="one-time-code"
          maxLength={6}
          {...form.bind('code', 'new_password')}
        />
        <NewPassword label="New password" {...form.bind('new_password', submit)} />
        <Submit form={form} title="Change password" onPress={submit} />
        <View>
          {sentAgain ? (
            <Text tone="muted" accessibilityLiveRegion="polite">
              Sent again. Only the newest code works.
            </Text>
          ) : (
            <Prompt
              text="No email yet?"
              title="Send it again"
              disabled={form.busy}
              onPress={() =>
                form.send(async () => {
                  await askForResetCode(email);
                  setSentAgain(true);
                })
              }
            />
          )}
          <Prompt text="Wrong address?" title="Change it" disabled={form.busy} onPress={toEmail} />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  fields: { gap: space.l },
});
