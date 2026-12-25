import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Link } from '@/components/button';
import { Field, Pair } from '@/components/input';
import { Screen } from '@/components/screen';
import { Text } from '@/components/text';
import { afterSignup, nameOf, useFrom } from '@/features/account/from';
import { passEmail } from '@/features/account/known-email';
import { Cap, NewPassword, Prompt, SendForm } from '@/features/account/parts';
import { useForm } from '@/features/account/use-form';
import { signUp } from '@/lib/api';
import { useUsernameFree } from '@/lib/hooks';
import { space } from '@/lib/theme';
import { checkAccount, checkProfile, TOO_YOUNG } from '@/lib/validate';

// In the order of the page, so that the first error is the highest one.
const empty = { first_name: '', last_name: '', email: '', age: '', username: '', password: '' };
const USERNAME_TAKEN = 'Someone already uses this. Try another.';

export default function Signup() {
  const from = useFrom();
  const form = useForm(empty);
  const free = useUsernameFree(form.values.username);
  const [emailTaken, setEmailTaken] = useState('');
  const { first_name, last_name, age, username, email, password } = form.values;

  const about = nameOf(from);
  const toLogin = () => router.replace({ pathname: '/login', params: from });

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

  const tooYoung = form.errors.age === TOO_YOUNG && {
    text: 'You can still',
    title: 'browse courses',
    onPress: () => router.replace('/explore'),
  };
  const theirs = !!emailTaken && emailTaken === email && {
    text: 'Is that your email?',
    title: 'Log in',
    onPress: () => {
      passEmail(email);
      toLogin();
    },
  };
  const usernameField = form.bind('username', 'password');
  return (
    <Screen title="Create your account" actions={<Cap />}>
      {about && <Text>Next, see if {about} fits you.</Text>}
      <SendForm form={form} title="Create account" way={tooYoung || theirs} onSend={submit}>
        <Pair>
          <Field
            label="First name"
            autoCapitalize="words"
            autoComplete="given-name"
            maxLength={50}
            {...form.bind('first_name', 'last_name')}
          />
          <Field
            label="Last name"
            autoCapitalize="words"
            autoComplete="family-name"
            maxLength={50}
            {...form.bind('last_name', 'email')}
          />
        </Pair>
        <Field
          label="Email"
          help="For your code if you forget your password"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          keyboardType="email-address"
          maxLength={254}
          {...form.bind('email', 'age')}
        />
        <Pair first={0.72}>
          <Field
            label="Age"
            help="17 or older"
            keyboardType="number-pad"
            maxLength={3}
            {...form.bind('age', 'username')}
          />
          <Field
            label="Username"
            help={free ? 'Available' : undefined}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="username-new"
            maxLength={30}
            {...usernameField}
            error={usernameField.error ?? (free === false ? USERNAME_TAKEN : undefined)}
          />
        </Pair>
        <NewPassword label="Password" {...form.bind('password', submit)} />
      </SendForm>
      <View style={styles.ways}>
        <Prompt text="Already have an account?" title="Log in" onPress={toLogin} />
        <Link title="Privacy" onPress={() => router.navigate('/privacy')} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  ways: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: space.l },
});
