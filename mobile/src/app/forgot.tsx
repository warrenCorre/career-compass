import { router } from 'expo-router';
import { useState } from 'react';

import { FormScreen } from '@/components/form-screen';
import { Body, Button, Field, Heading, Problem } from '@/components/ui';
import { ApiError, askForResetCode, resetPassword } from '@/lib/api';
import { checkEmail, checkPassword } from '@/lib/validate';

export default function Forgot() {
  const [step, setStep] = useState<'email' | 'code' | 'done'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  async function run(found: Record<string, string | undefined>, work: () => Promise<void>) {
    if (busy) return;
    setErrors(found);
    setProblem('');
    if (Object.values(found).some(Boolean)) return;
    setBusy(true);
    try {
      await work();
    } catch (error) {
      if (error instanceof ApiError) setErrors(error.fields);
      setProblem((error as Error).message);
    }
    setBusy(false);
  }

  const sendCode = () =>
    run({ email: checkEmail(email) }, async () => {
      await askForResetCode(email.trim());
      setCode('');
      setStep('code');
    });

  const change = () =>
    run(
      {
        code: /^[0-9]{6}$/.test(code) ? undefined : 'Enter the 6 numbers from the email.',
        new_password: checkPassword(password),
      },
      async () => {
        await resetPassword({ email: email.trim(), code, new_password: password });
        setStep('done');
      },
    );

  if (step === 'done') {
    return (
      <FormScreen>
        <Heading>Password changed</Heading>
        <Body>You were logged out on every phone. Log in with your new password.</Body>
        <Button title="Log in" onPress={() => router.dismissTo('/login')} />
      </FormScreen>
    );
  }
  if (step === 'code') {
    return (
      <FormScreen key="code">
        <Heading>Check your email</Heading>
        <Body>
          If {email.trim()} has an account, we sent it a 6-number code. It works for 15 minutes. Look
          in your spam folder too.
        </Body>
        <Field
          label="Code"
          value={code}
          error={errors.code}
          onChangeText={setCode}
          keyboardType="number-pad"
          autoComplete="one-time-code"
          maxLength={6}
        />
        <Field
          label="New password"
          value={password}
          error={errors.new_password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
          returnKeyType="go"
          onSubmitEditing={change}
        />
        {!!problem && <Problem message={problem} />}
        <Button title="Change password" onPress={change} busy={busy} />
        <Button title="Use another email" kind="outline" onPress={() => setStep('email')} />
      </FormScreen>
    );
  }
  return (
    <FormScreen key="email">
      <Heading>Forgot your password?</Heading>
      <Body>Enter the email you signed up with, and we&apos;ll send you a code.</Body>
      <Field
        label="Email"
        value={email}
        error={errors.email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        keyboardType="email-address"
        returnKeyType="go"
        onSubmitEditing={sendCode}
      />
      {!!problem && <Problem message={problem} />}
      <Button title="Send the code" onPress={sendCode} busy={busy} />
    </FormScreen>
  );
}
