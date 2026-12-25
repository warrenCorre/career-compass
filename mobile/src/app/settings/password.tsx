import { StyleSheet, View } from 'react-native';

import { Field } from '@/components/input';
import { Screen } from '@/components/screen';
import { Text } from '@/components/text';
import { NewPassword, Submit } from '@/features/account/parts';
import { useForm } from '@/features/account/use-form';
import { changePassword } from '@/lib/api';
import { goBack } from '@/lib/links';
import { notify } from '@/lib/notice';
import { space } from '@/lib/theme';
import { checkPassword } from '@/lib/validate';

export default function ChangePassword() {
  const form = useForm({ password: '', new_password: '' });

  function submit() {
    const fine = form.check({
      password: form.values.password ? undefined : 'Enter the password you use now.',
      new_password: checkPassword(form.values.new_password),
    });
    if (!fine) return;
    form.send(
      async () => {
        await changePassword(form.values);
        goBack();
        notify('Your password is changed.');
      },
      (error) => (error.status === 403 ? 'password' : undefined),
    );
  }

  return (
    <Screen title="Change password" footer={<Submit form={form} title="Change password" onPress={submit} />}>
      <Text tone="muted">You stay logged in here. Any other phone will have to log in again.</Text>
      <View style={styles.fields}>
        <Field
          label="Current password"
          secureTextEntry
          autoCapitalize="none"
          autoComplete="current-password"
          maxLength={128}
          {...form.bind('password', 'new_password')}
        />
        <NewPassword label="New password" {...form.bind('new_password', submit)} />
      </View>
      <Text kind="small" tone="muted">
        Forgot your current one? Log out, then choose “Forgot your password?” on the login screen.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  fields: { gap: space.l },
});
