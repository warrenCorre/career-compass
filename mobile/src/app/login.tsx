import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Link } from '@/components/button';
import { Field } from '@/components/input';
import { Screen } from '@/components/screen';
import { Text } from '@/components/text';
import { afterLogin, nameOf, useFrom } from '@/features/account/from';
import { passEmail, useKnownEmail } from '@/features/account/known-email';
import { Cap, Prompt, SendForm } from '@/features/account/parts';
import { useForm } from '@/features/account/use-form';
import { logIn } from '@/lib/api';
import { space } from '@/lib/theme';

export default function Login() {
  const from = useFrom();
  const form = useForm({ identifier: useKnownEmail(), password: '' });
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

  const about = nameOf(from);
  return (
    <Screen title="Log in" actions={<Cap />}>
      {about && <Text>See if {about} fits you.</Text>}
      <SendForm form={form} title="Log in" onSend={submit}>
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
      </SendForm>
      <View style={styles.ways}>
        <Link
          title="Forgot your password?"
          onPress={() => {
            passEmail(identifier.includes('@') ? identifier : undefined);
            router.navigate({ pathname: '/forgot', params: from });
          }}
        />
        <Prompt
          text="New here?"
          title="Create account"
          onPress={() => router.replace({ pathname: '/signup', params: from })}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  ways: { gap: space.l },
});
