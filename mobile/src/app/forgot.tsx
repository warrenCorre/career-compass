import { router, Stack } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Link } from '@/components/button';
import { Field } from '@/components/input';
import { Screen } from '@/components/screen';
import { Text } from '@/components/text';
import { afterLogin, useFrom } from '@/features/account/from';
import { passEmail, useKnownEmail } from '@/features/account/known-email';
import { Cap, NewPassword, Prompt, SendForm, useBackButton } from '@/features/account/parts';
import { useForm } from '@/features/account/use-form';
import { askForResetCode, logIn, resetPassword } from '@/lib/api';
import { notify } from '@/lib/notice';
import { space } from '@/lib/theme';
import { checkEmail, checkPassword } from '@/lib/validate';

export default function Forgot() {
  const from = useFrom();
  const form = useForm({ email: useKnownEmail(), code: '', new_password: '' });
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
      <Screen key="email" title="Forgot your password?" actions={<Cap />}>
        <Stack.Screen options={{ gestureEnabled: true }} />
        <Text>We&apos;ll email you a 6-number code.</Text>
        <SendForm form={form} title="Send the code" onSend={sendCode}>
          <Field
            label="Email"
            help="The one you signed up with"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            keyboardType="email-address"
            maxLength={254}
            {...form.bind('email', sendCode)}
          />
        </SendForm>
        <Link title="I already have a code" onPress={() => !form.busy && emailIsFine() && toCode()} />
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
      passEmail(email);
      router.dismissTo({ pathname: '/login', params: from });
    }
    notify('Your password is changed.');
  }
  function submit() {
    const fine = form.check({
      code: /^[0-9]{6}$/.test(code) ? undefined : 'Enter the 6 numbers from the email.',
      new_password: checkPassword(new_password),
    });
    if (!fine) return;
    form.send(change, (error) => {
      // The email is on the step before this one, and so is what's wrong with it.
      if (error.fields.email) toEmail();
      return error.status === 400 ? 'code' : undefined;
    });
  }
  return (
    <Screen key="code" title="Check your email" actions={<Cap />} onBack={toEmail}>
      <Stack.Screen options={{ gestureEnabled: false }} />
      <Text>
        If {email} has an account, the code is in its inbox or spam folder. It works for 15 minutes.
      </Text>
      <SendForm form={form} title="Change password" onSend={submit}>
        <Field
          label="Code"
          help="6 numbers"
          autoFocus
          keyboardType="number-pad"
          autoComplete="one-time-code"
          maxLength={6}
          {...form.bind('code', 'new_password')}
        />
        <NewPassword label="New password" {...form.bind('new_password', submit)} />
      </SendForm>
      <View style={styles.ways}>
        {sentAgain ? (
          <Text accessibilityLiveRegion="polite">Sent again. Only the newest code works.</Text>
        ) : (
          <Prompt
            text="No email yet?"
            title="Send it again"
            onPress={() =>
              form.send(async () => {
                await askForResetCode(email);
                setSentAgain(true);
              })
            }
          />
        )}
        <Prompt text="Wrong address?" title="Change it" onPress={toEmail} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  ways: { gap: space.l },
});
