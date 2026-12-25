import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Field } from '@/components/input';
import { Logo } from '@/components/logo';
import { Screen } from '@/components/screen';
import { afterLogin, useFrom } from '@/features/account/from';
import { Intro, Prompt, Submit } from '@/features/account/parts';
import { useForm } from '@/features/account/use-form';
import { logIn } from '@/lib/api';
import { colors, space } from '@/lib/theme';

export default function Login() {
  const from = useFrom();
  const { email = '' } = useLocalSearchParams<{ email?: string }>();
  const form = useForm({ identifier: email, password: '' });
  const { identifier, password } = form.values;

  function submit() {
    const fine = form.check({
      identifier: identifier.trim() ? undefined : 'Enter your email or username.',
      password: password ? undefined : 'Enter your password.',
    });
    if (!fine) return;
    form.send(
      () => logIn(form.values, afterLogin(from)),
      (error) => (error.status === 401 ? 'password' : undefined),
    );
  }

  const about = from.course ? 'this course' : from.field;
  return (
    <Screen circles>
      <View style={styles.top}>
        <Logo size={64} color={colors.green} needle={colors.white} />
        <Intro
          title="Welcome back"
          text={about ? `Log in to see if ${about} fits you.` : 'Log in to see your matches and saved courses.'}
        />
      </View>
      <View style={styles.fields}>
        <Field
          label="Email or username"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="username"
          keyboardType="email-address"
          maxLength={254}
          {...form.bind('identifier', 'password')}
        />
        <Field
          label="Password"
          secureTextEntry
          autoCapitalize="none"
          autoComplete="current-password"
          maxLength={128}
          {...form.bind('password', submit)}
        />
        <Submit form={form} title="Log in" onPress={submit} />
        <View>
          <Prompt
            title="Forgot your password?"
            onPress={() =>
              router.navigate({
                pathname: '/forgot',
                params: { ...from, email: identifier.includes('@') ? identifier.trim() : undefined },
              })
            }
          />
          <Prompt
            text="New here?"
            title="Create an account"
            onPress={() => router.replace({ pathname: '/signup', params: from })}
          />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { gap: space.m },
  fields: { gap: space.l },
});
