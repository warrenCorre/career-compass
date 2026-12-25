import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { FormScreen } from '@/components/form-screen';
import { Logo } from '@/components/logo';
import { Body, Button, Field, Heading, Problem } from '@/components/ui';
import { logIn } from '@/lib/api';
import { colors, fonts } from '@/lib/theme';

export default function Login() {
  const { field } = useLocalSearchParams<{ field?: string }>();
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
      await logIn({ identifier, password }, field);
    } catch (error) {
      setProblem((error as Error).message);
      setBusy(false);
    }
  }

  return (
    <FormScreen>
      <View style={styles.top}>
        <View style={styles.logo}>
          <Logo size={62} color={colors.ink} needle={colors.white} />
        </View>
        <Heading style={styles.title}>CareerCompass</Heading>
        <Body style={styles.centered}>
          {field ? `Log in to see if ${field} fits you` : 'Continue your career journey'}
        </Body>
      </View>
      <Field
        label="Email or username"
        icon="person"
        value={identifier}
        onChangeText={setIdentifier}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username"
        keyboardType="email-address"
      />
      <Field
        label="Password"
        icon="lock"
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
      <View style={styles.or}>
        <View style={styles.line} />
        <Text style={styles.orText}>New to CareerCompass?</Text>
        <View style={styles.line} />
      </View>
      <Button title="Create an account" kind="outline" onPress={() => router.replace({ pathname: '/signup', params: { field } })} />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  top: { alignItems: 'center', gap: 4, marginBottom: 8 },
  logo: {
    width: 100,
    height: 100,
    marginBottom: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 50,
    borderWidth: 2,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  title: { color: colors.green },
  centered: { textAlign: 'center' },
  or: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  line: { flex: 1, height: 1, backgroundColor: colors.line },
  orText: { fontFamily: fonts.body, fontSize: 14, color: colors.muted },
});
