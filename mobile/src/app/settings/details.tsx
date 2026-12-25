import { Stack, useNavigation } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Field, Pair } from '@/components/input';
import { Screen } from '@/components/screen';
import { Bar, Shapes } from '@/components/shapes';
import { Loading } from '@/components/state';
import { Text } from '@/components/text';
import { SendForm, useBackButton } from '@/features/account/parts';
import { useForm } from '@/features/account/use-form';
import { updateMe, type User } from '@/lib/api';
import { ask } from '@/lib/ask';
import { useMe } from '@/lib/data';
import { goBack } from '@/lib/links';
import { notify } from '@/lib/notice';
import { corner, space } from '@/lib/theme';
import { checkProfile } from '@/lib/validate';

export default function MyDetails() {
  const { data, error, retry } = useMe();
  if (data) return <Details me={data} />;
  return (
    <Screen title="My details">
      <Loading error={error} retry={retry}>
        <Shapes>
          <Bar width="60%" />
          <Bar width="70%" />
          <Bar height={137} round={corner} />
          <Bar height={54} round={corner} />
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
  const navigation = useNavigation();
  const changed = Object.entries(start).some(([name, value]) => value !== form.values[name as keyof typeof start]);
  // Once they tapped Save, there is nothing left to ask.
  const back = changed && !form.busy ? leave : undefined;
  useBackButton(back);

  async function leave() {
    const sure = await ask({
      title: 'Leave without saving?',
      text: 'What you changed will be lost.',
      yes: 'Leave',
      no: 'Stay',
      danger: true,
    });
    if (sure) goBack();
  }

  function save() {
    if (!form.check(checkProfile(form.values))) return;
    form.send(async () => {
      await updateMe({ ...form.values, age: Number(form.values.age) });
      // They may have left while it was being saved.
      if (navigation.isFocused()) goBack();
      notify('Your details are saved.');
    });
  }

  return (
    <Screen title="My details" onBack={back}>
      <Stack.Screen options={{ gestureEnabled: !back }} />
      <View style={styles.fixed}>
        <Fact name="Username" value={me.username} />
        <Fact name="Email" value={me.email} />
        <Text kind="small" tone="muted">
          You log in with these. They can&apos;t be changed.
        </Text>
      </View>
      <SendForm form={form} title="Save" onSend={save}>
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
            {...form.bind('last_name', 'age')}
          />
        </Pair>
        <Field label="Age" help="17 or older" keyboardType="number-pad" maxLength={3} {...form.bind('age', save)} />
      </SendForm>
    </Screen>
  );
}

function Fact({ name, value }: { name: string; value: string }) {
  return (
    <View accessible style={styles.fact}>
      <Text tone="muted" style={styles.name}>
        {name}
      </Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fixed: { gap: space.xs },
  fact: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.m },
  name: { minWidth: 80 },
  value: { flexShrink: 1 },
});
