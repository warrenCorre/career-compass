import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Field } from '@/components/input';
import { Screen } from '@/components/screen';
import { afterSignup, useFrom } from '@/features/account/from';
import { Intro, NewPassword, Prompt, Submit, useBackButton } from '@/features/account/parts';
import { useForm } from '@/features/account/use-form';
import { signUp } from '@/lib/api';
import { useUsernameFree } from '@/lib/hooks';
import { goBack } from '@/lib/links';
import { space } from '@/lib/theme';
import { checkAccount, checkProfile, TOO_YOUNG } from '@/lib/validate';

const empty = { first_name: '', last_name: '', age: '', username: '', email: '', password: '' };
const USERNAME_TAKEN = 'Someone already uses this. Try another.';

export default function Signup() {
  const from = useFrom();
  const [step, setStep] = useState(1);
  const form = useForm(empty);
  const free = useUsernameFree(form.values.username);
  const [emailTaken, setEmailTaken] = useState('');

  const toStart = useCallback(() => setStep(1), []);
  useBackButton(step === 2 ? toStart : undefined);

  const about = from.course ? 'this course' : from.field;
  const toLogin = (email?: string) => router.replace({ pathname: '/login', params: { ...from, email } });

  if (step === 1) {
    const next = () => {
      if (form.check(checkProfile(form.values))) setStep(2);
    };
    return (
      <Screen
        key={1}
        circles
        onBack={goBack}
        footer={<Submit form={form} title="Next" onPress={next} />}
      >
        <Intro
          step="Step 1 of 2"
          title="Create your account"
          text={`${about ? `Then we'll ask what you like, to see if ${about} fits you.` : 'It keeps your matches and saved courses.'} You need to be at least 17.`}
        />
        <View style={styles.fields}>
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
            {...form.bind('last_name', 'age')}
          />
          <Field label="Age" keyboardType="number-pad" maxLength={3} {...form.bind('age', next)} />
          <View>
            {form.errors.age === TOO_YOUNG && (
              <Prompt
                text="You can still"
                title="look around"
                onPress={() => router.replace('/explore')}
              />
            )}
            <Prompt text="Already have an account?" title="Log in" onPress={() => toLogin()} />
          </View>
        </View>
      </Screen>
    );
  }

  const { first_name, last_name, age, username, email, password } = form.values;
  function submit() {
    const found = checkAccount(form.values);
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
  const usernameField = form.bind('username', 'email');
  return (
    <Screen
      key={2}
      circles
      onBack={toStart}
      footer={<Submit form={form} title="Create account" onPress={submit} />}
    >
      <Intro
        step="Step 2 of 2"
        title="How you'll log in"
        text="If you forget your password, we'll email you a code to make a new one."
      />
      <View style={styles.fields}>
        <Field
          label="Username"
          autoFocus
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="username-new"
          maxLength={30}
          {...usernameField}
          error={usernameField.error ?? (free === false ? USERNAME_TAKEN : undefined)}
          good={free ? 'You can use this username.' : undefined}
        />
        <Field
          label="Email"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          keyboardType="email-address"
          maxLength={254}
          {...form.bind('email', 'password')}
        />
        {!!emailTaken && emailTaken === email && (
          <Prompt text="Is it yours?" title="Log in instead" onPress={() => toLogin(email.trim())} />
        )}
        <NewPassword label="Password" {...form.bind('password', submit)} />
        <Prompt title="How we use your details" onPress={() => router.push('/privacy')} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  fields: { gap: space.l },
});
