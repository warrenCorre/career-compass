import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { FormScreen } from '@/components/form-screen';
import { Bar, Shapes } from '@/components/shapes';
import { Body, Button, Field, Heading, Loading, Problem } from '@/components/ui';
import { ApiError, changePassword, deleteAccount, getMe, logOut, updateMe, type User } from '@/lib/api';
import { useLoad } from '@/lib/hooks';
import { colors, fonts } from '@/lib/theme';
import { checkPassword, checkProfile, type Errors, type ProfileForm } from '@/lib/validate';

export default function Account() {
  const { data: me, error, retry } = useLoad(getMe);
  return (
    <FormScreen>
      {me ? (
        <Profile me={me} />
      ) : (
        <Loading error={error} retry={retry}>
          <Shapes style={styles.shapes}>
            <Bar width={92} height={92} round={46} />
            <Bar width="55%" height={28} />
            <Bar width="70%" />
            <Bar height={54} round={27} />
          </Shapes>
        </Loading>
      )}
      {me && <Password />}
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

function Password() {
  const [step, setStep] = useState<'closed' | 'open' | 'done'>('closed');
  const [password, setPassword] = useState('');
  const [next, setNext] = useState('');
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  const close = (to: 'closed' | 'done') => {
    setStep(to);
    setPassword('');
    setNext('');
    setErrors({});
    setProblem('');
  };

  async function submit() {
    if (busy) return;
    const found = {
      password: password ? undefined : 'Enter the password you use now.',
      new_password: checkPassword(next),
    };
    setErrors(found);
    setProblem('');
    if (found.password || found.new_password) return;
    setBusy(true);
    try {
      await changePassword({ password, new_password: next });
      close('done');
    } catch (error) {
      if (error instanceof ApiError) setErrors(error.fields);
      setProblem((error as Error).message);
    }
    setBusy(false);
  }

  if (step !== 'open') {
    return (
      <>
        {step === 'done' && (
          <Body accessibilityLiveRegion="polite" style={styles.done}>
            Password changed. If you were logged in on another phone, log in there again.
          </Body>
        )}
        <Button title="Change my password" kind="outline" onPress={() => setStep('open')} />
      </>
    );
  }
  return (
    <View style={styles.open}>
      <Heading style={styles.title}>Change your password</Heading>
      <Field
        label="Current password"
        value={password}
        error={errors.password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
      />
      <Field
        label="New password"
        value={next}
        error={errors.new_password}
        onChangeText={setNext}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        returnKeyType="go"
        onSubmitEditing={submit}
      />
      {!!problem && <Problem message={problem} />}
      <Button title="Change password" onPress={submit} busy={busy} />
      <Button title="Cancel" kind="outline" onPress={() => close('closed')} />
    </View>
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
    <View style={styles.open}>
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
  shapes: { alignItems: 'center' },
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
  open: { gap: 14, paddingVertical: 12 },
  done: { textAlign: 'center', color: colors.green },
  title: { fontSize: 22, lineHeight: 28 },
});
