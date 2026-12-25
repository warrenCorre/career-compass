import { Field } from '@/components/input';
import { Panel, Point } from '@/components/list';
import { Screen } from '@/components/screen';
import { Text } from '@/components/text';
import { Submit } from '@/features/account/parts';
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
    <Screen
      title="Delete account"
      footer={<Submit form={form} title="Delete for good" kind="danger" onPress={submit} />}
    >
      <Panel style={{ gap: space.s }}>
        <Text kind="heading">This removes</Text>
        <Point text="Your name, age, username and email" />
        <Point text="Your answers and results" />
        <Point text="Your saved courses" />
        <Text style={{ marginTop: space.s }}>We can&apos;t bring them back.</Text>
      </Panel>
      <Field
        label="Your password"
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        maxLength={128}
        {...form.bind('password', submit)}
      />
    </Screen>
  );
}
