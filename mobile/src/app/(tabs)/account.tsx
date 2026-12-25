import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { FormScreen } from '@/components/form-screen';
import { Body, Button, Field, Heading, Loading, Problem } from '@/components/ui';
import { ApiError, deleteAccount, getMe, logOut, updateMe, type User } from '@/lib/api';
import { useLoad } from '@/lib/hooks';
import { colors, fonts } from '@/lib/theme';
import { checkProfile, type Errors, type ProfileForm } from '@/lib/validate';

export default function Account() {
  const { data: me, error, retry } = useLoad(getMe);
  return (
    <FormScreen>
      {me ? <Profile me={me} /> : <Loading error={error} retry={retry} />}
      <Button title="Log out" kind="outline" onPress={logOut} />
      <Button title="Privacy" kind="text" onPress={() => router.push('/privacy')} />
      {me && <Delete />}
    </FormScreen>
  );
}

function Profile({ me }: { me: User }) {
  const [saved, setSaved] = useState(me);
  const [form, setForm] = useState<ProfileForm | null>(null);
  const [errors, setErrors] = useState<Errors<ProfileForm>>({});
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  if (!form) {
    return (
      <>
        <View style={styles.me}>
          <View style={styles.initials} aria-hidden>
            <Text style={styles.initialsText}>{saved.first_name[0] + saved.last_name[0]}</Text>
          </View>
          <Heading style={styles.name}>
            {saved.first_name} {saved.last_name}
          </Heading>
          <Body>@{saved.username}</Body>
          <Body>{saved.email}</Body>
          <Body>Age {saved.age}</Body>
        </View>
        <Button
          title="Edit my details"
          onPress={() =>
            setForm({
              first_name: saved.first_name,
              last_name: saved.last_name,
              age: String(saved.age),
            })
          }
        />
      </>
    );
  }

  const bind = (name: keyof ProfileForm) => ({
    value: form[name],
    error: errors[name],
    onChangeText: (value: string) => setForm({ ...form, [name]: value }),
  });

  async function save(details: ProfileForm) {
    const found = checkProfile(details);
    setErrors(found);
    setProblem('');
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      setSaved(await updateMe({ ...details, age: Number(details.age) }));
      setForm(null);
    } catch (error) {
      if (error instanceof ApiError) setErrors(error.fields);
      setProblem((error as Error).message);
    }
    setBusy(false);
  }

  return (
    <>
      <Heading>Edit my details</Heading>
      <Field label="First name" autoComplete="given-name" {...bind('first_name')} />
      <Field label="Last name" autoComplete="family-name" {...bind('last_name')} />
      <Field label="Age" keyboardType="number-pad" maxLength={3} {...bind('age')} />
      {!!problem && <Problem message={problem} />}
      <Button title="Save" onPress={() => save(form)} busy={busy} />
      <Button
        title="Cancel"
        kind="outline"
        onPress={() => {
          setForm(null);
          setErrors({});
          setProblem('');
        }}
      />
    </>
  );
}

function Delete() {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (busy) return;
    if (!password) {
      setProblem('Enter your password.');
      return;
    }
    setProblem('');
    setBusy(true);
    try {
      await deleteAccount(password);
    } catch (error) {
      setProblem((error as Error).message);
      setBusy(false);
    }
  }

  if (!open) {
    return <Button title="Delete my account" kind="danger" onPress={() => setOpen(true)} />;
  }
  return (
    <View style={styles.delete}>
      <Heading style={styles.title}>Delete your account?</Heading>
      <Body>
        This removes your details, your results and your saved courses for good. We can&apos;t bring
        them back.
      </Body>
      <Field
        label="Your password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
      />
      {!!problem && <Problem message={problem} />}
      <Button title="Delete for good" kind="danger" onPress={submit} busy={busy} />
      <Button
        title="Keep my account"
        onPress={() => {
          setOpen(false);
          setPassword('');
          setProblem('');
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  me: { alignItems: 'center' },
  initials: {
    width: 92,
    height: 92,
    marginBottom: 12,
    borderRadius: 46,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.green,
  },
  initialsText: { fontFamily: fonts.heading, fontSize: 34, lineHeight: 42, color: colors.white },
  name: { textAlign: 'center' },
  delete: { gap: 14, paddingTop: 12 },
  title: { fontSize: 22, lineHeight: 28 },
});
