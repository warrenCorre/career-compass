import { Stack } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Sheet } from '@/components/controls';
import { Field } from '@/components/input';
import { Panel } from '@/components/list';
import { Screen } from '@/components/screen';
import { Bar, Shapes } from '@/components/shapes';
import { Loading } from '@/components/state';
import { Text } from '@/components/text';
import { Submit, useBackButton } from '@/features/account/parts';
import { useForm } from '@/features/account/use-form';
import { updateMe, type User } from '@/lib/api';
import { useMe } from '@/lib/data';
import { goBack } from '@/lib/links';
import { notify } from '@/lib/notice';
import { space } from '@/lib/theme';
import { checkProfile } from '@/lib/validate';

export default function MyDetails() {
  const { data, error, retry } = useMe();
  if (data) return <Details me={data} />;
  return (
    <Screen title="My details">
      <Loading error={error} retry={retry}>
        <Shapes>
          <Bar height={52} round={12} />
          <Bar height={52} round={12} />
          <Bar height={52} round={12} />
        </Shapes>
      </Loading>
    </Screen>
  );
}

function Details({ me }: { me: User }) {
  const [start] = useState({
    first_name: me.first_name,
    last_name: me.last_name,
    age: String(me.age),
  });
  const form = useForm(start);
  const [leaving, setLeaving] = useState(false);
  const changed = Object.entries(start).some(([name, value]) => value !== form.values[name as keyof typeof start]);
  const back = changed ? () => setLeaving(true) : undefined;
  useBackButton(back);

  function save() {
    setLeaving(false);
    if (!form.check(checkProfile(form.values))) return;
    form.send(async () => {
      await updateMe({ ...form.values, age: Number(form.values.age) });
      goBack();
      notify('Your details are saved.');
    });
  }

  return (
    <Screen title="My details" onBack={back}>
      <Stack.Screen options={{ gestureEnabled: !changed }} />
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
        <Field label="Age" keyboardType="number-pad" maxLength={3} {...form.bind('age', save)} />
        <Submit form={form} title="Save" onPress={save} />
      </View>
      <Panel style={styles.fixed}>
        <Fact name="Username" value={me.username} />
        <Fact name="Email" value={me.email} />
        <Text kind="small" tone="muted">
          You log in with these. They can&apos;t be changed.
        </Text>
      </Panel>
      <Sheet title="Save your changes?" visible={leaving} onClose={() => setLeaving(false)}>
        <View style={styles.sheet}>
          <Button title="Save" onPress={save} />
          <Button title="Leave without saving" kind="text" onPress={goBack} />
        </View>
      </Sheet>
    </Screen>
  );
}

function Fact({ name, value }: { name: string; value: string }) {
  return (
    <View accessible>
      <Text kind="small" tone="muted">
        {name}
      </Text>
      <Text>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fields: { gap: space.l },
  fixed: { gap: space.m },
  sheet: { gap: space.s, paddingHorizontal: space.xl, paddingTop: space.s },
});
