import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Field } from '@/components/input';
import { Screen } from '@/components/screen';
import { afterSignup, useFrom } from '@/features/account/from';
import { Intro, NewPassword, Prompt, Submit } from '@/features/account/parts';
import { useForm } from '@/features/account/use-form';
import { signUp } from '@/lib/api';
import { useUsernameFree } from '@/lib/hooks';
import { space } from '@/lib/theme';
import { checkAccount, checkProfile, TOO_YOUNG } from '@/lib/validate';

const empty = { first_name: '', last_name: '', age: '', email: '', username: '', password: '' };
const USERNAME_TAKEN = 'Someone already uses this. Try another.';

export default function Signup() {
  const from = useFrom();
  const form = useForm(empty);
  const free = useUsernameFree(form.values.username);
  const [emailTaken, setEmailTaken] = useState('');
  const { first_name, last_name, age, username, email, password } = form.values;

  const about = from.course ? 'this course' : from.field;
  const toLogin = (known?: string) =>
    router.replace({ pathname: '/login', params: { ...from, email: known } });

  function submit() {
    const found = { ...checkProfile(form.values), ...checkAccount(form.values) };
    if (free === false) found.username = USERNAME_TAKEN;
    if (!form.check(found)) return;
    form.send(
      () =>
        signUp(
          { first_name, last_name, age: Number(age), username, email: email.trim(), password },
          afterSignup(from),
        ),
      (error) => {
        if (error.status !== 409) return undefined;
        if (error.message.startsWith('Username')) return 'username';
        setEmailTaken(email);
        return 'email';
      },
    );
  }

  const usernameField = form.bind('username', 'password');
  return (
    <Screen circles>
      <Intro
        title="Create your account"
        text={
          about
            ? `Then we'll ask what you like, to see if ${about} fits you.`
            : 'It keeps your matches and saved courses.'
        }
      />
      <View style={styles.fields}>
        <View style={styles.names}>
          <View style={styles.name}>
            <Field
              label="First name"
              autoCapitalize="words"
              autoComplete="given-name"
              maxLength={50}
              {...form.bind('first_name', 'last_name')}
            />
          </View>
          <View style={styles.name}>
            <Field
              label="Last name"
              autoCapitalize="words"
              autoComplete="family-name"
              maxLength={50}
              {...form.bind('last_name', 'age')}
            />
          </View>
        </View>
        <Field
          label="Age"
          help="You need to be at least 17."
          keyboardType="number-pad"
          maxLength={3}
          {...form.bind('age', 'email')}
        />
        {form.errors.age === TOO_YOUNG && (
          <Prompt text="You can still" title="look around" onPress={() => router.replace('/explore')} />
        )}
        <Field
          label="Email"
          help="We send a code here if you forget your password."
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          keyboardType="email-address"
          maxLength={254}
          {...form.bind('email', 'username')}
        />
        {!!emailTaken && emailTaken === email && (
          <Prompt text="Is it yours?" title="Log in instead" onPress={() => toLogin(email.trim())} />
        )}
        <Field
          label="Username"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="username-new"
          maxLength={30}
          {...usernameField}
          error={usernameField.error ?? (free === false ? USERNAME_TAKEN : undefined)}
          good={free ? 'You can use this username.' : undefined}
        />
        <NewPassword label="Password" {...form.bind('password', submit)} />
        <Submit form={form} title="Create account" onPress={submit} />
        <View>
          <Prompt text="Already have an account?" title="Log in" onPress={() => toLogin()} />
          <Prompt title="How we use your details" onPress={() => router.navigate('/privacy')} />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  fields: { gap: space.l },
  names: { flexDirection: 'row', gap: space.m },
  name: { flex: 1 },
});
