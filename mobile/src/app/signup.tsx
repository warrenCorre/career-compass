import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { FormScreen } from '@/components/form-screen';
import { Body, Button, Field, Heading, Problem } from '@/components/ui';
import { ApiError, signUp } from '@/lib/api';
import { useUsernameFree } from '@/lib/hooks';
import { checkSignup, type Errors, type SignupForm } from '@/lib/validate';

const empty: SignupForm = {
  first_name: '',
  last_name: '',
  age: '',
  username: '',
  email: '',
  password: '',
};

export default function Signup() {
  const { field } = useLocalSearchParams<{ field?: string }>();
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState<Errors<SignupForm>>({});
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  const free = useUsernameFree(form.username);

  const bind = (name: keyof SignupForm) => ({
    value: form[name],
    error: errors[name],
    onChangeText: (value: string) => {
      setForm((old) => ({ ...old, [name]: value }));
      setErrors((old) => ({ ...old, [name]: undefined }));
    },
  });

  async function submit() {
    if (busy) return;
    const found = checkSignup(form);
    setErrors(found);
    setProblem(Object.keys(found).length ? 'Please check the highlighted details.' : '');
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      await signUp({ ...form, email: form.email.trim(), age: Number(form.age) }, field);
    } catch (error) {
      if (error instanceof ApiError) setErrors(error.fields);
      setProblem((error as Error).message);
      setBusy(false);
    }
  }

  return (
    <FormScreen>
      <Heading>Create your account</Heading>
      <Body>
        {field ? `Then we'll ask what you like, to see if ${field} fits you. ` : ''}
        You need to be at least 17 to sign up.
      </Body>
      <Field label="First name" autoComplete="given-name" {...bind('first_name')} />
      <Field label="Last name" autoComplete="family-name" {...bind('last_name')} />
      <Field label="Age" keyboardType="number-pad" maxLength={3} {...bind('age')} />
      <Field
        label="Username"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username-new"
        {...bind('username')}
        error={errors.username ?? (free === false ? 'Someone already uses this. Try another.' : undefined)}
        good={free ? 'You can use this username.' : undefined}
      />
      <Field
        label="Email"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        keyboardType="email-address"
        {...bind('email')}
      />
      <Field
        label="Password"
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        returnKeyType="go"
        onSubmitEditing={submit}
        {...bind('password')}
      />
      {!!problem && <Problem message={problem} />}
      <Button title="Create account" onPress={submit} busy={busy} />
      <Button
        title="I already have an account"
        kind="outline"
        onPress={() => router.replace({ pathname: '/login', params: { field } })}
      />
      <Button title="How we use your details" kind="text" onPress={() => router.push('/privacy')} />
    </FormScreen>
  );
}
