import { StyleSheet, View } from 'react-native';

import { Field } from '@/components/input';
import { Point } from '@/components/list';
import { Screen } from '@/components/screen';
import { Text } from '@/components/text';
import { SendForm } from '@/features/account/parts';
import { useForm } from '@/features/account/use-form';
import { deleteAccount, whoAmI } from '@/lib/api';
import { notify } from '@/lib/notice';
import { saveProgress } from '@/lib/storage';
import { space } from '@/lib/theme';

export default function DeleteMyAccount() {
  const form = useForm({ password: '' });
  const { password } = form.values;

  function submit() {
    if (!form.check({ password: password ? undefined : 'Enter your password.' })) return;
    form.send(
      async () => {
        const { id } = await whoAmI();
        await deleteAccount(password);
        notify('Your account is deleted.');
        await saveProgress(id, null).catch(() => {});
      },
      (error) => (error.status === 403 ? 'password' : undefined),
    );
  }

  return (
    <Screen title="Delete account">
      <View style={styles.what}>
        <Text kind="heading">This removes</Text>
        <Point text="Your name, age, username and email" />
        <Point text="Your answers and results" />
        <Point text="Your saved courses" />
        <Text>We can&apos;t bring them back.</Text>
      </View>
      <SendForm form={form} title="Delete for good" kind="danger" onSend={submit}>
        <Field
          label="Your password"
          secureTextEntry
          autoCapitalize="none"
          autoComplete="current-password"
          maxLength={128}
          {...form.bind('password', submit)}
        />
      </SendForm>
    </Screen>
  );
}

const styles = StyleSheet.create({
  what: { gap: space.s },
});
