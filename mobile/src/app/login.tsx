import { router } from 'expo-router';
import { useState } from 'react';

import { FormScreen } from '@/components/form-screen';
import { Button, Field, Heading, Problem } from '@/components/ui';
import { logIn } from '@/lib/api';

export default function Login() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (busy) return;
    if (!identifier.trim() || !password) {
      setProblem('Enter your email or username, and your password.');
      return;
    }
    setProblem('');
    setBusy(true);
    try {
      await logIn({ identifier, password });
    } catch (error) {
      setProblem((error as Error).message);
      setBusy(false);
    }
  }

  return (
    <FormScreen>
      <Heading>Log in</Heading>
      <Field
        label="Email or username"
        value={identifier}
        onChangeText={setIdentifier}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username"
        keyboardType="email-address"
      />
      <Field
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        returnKeyType="go"
        onSubmitEditing={submit}
      />
      {!!problem && <Problem message={problem} />}
      <Button title="Log in" onPress={submit} busy={busy} />
      <Button title="Forgot your password?" kind="text" onPress={() => router.push('/forgot')} />
    </FormScreen>
  );
}
