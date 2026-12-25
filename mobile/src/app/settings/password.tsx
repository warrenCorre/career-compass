import { useNavigation } from 'expo-router';

import { Link } from '@/components/button';
import { Field } from '@/components/input';
import { Screen } from '@/components/screen';
import { Text } from '@/components/text';
import { passEmail } from '@/features/account/known-email';
import { NewPassword, SendForm } from '@/features/account/parts';
import { useForm } from '@/features/account/use-form';
import { changePassword, logOut } from '@/lib/api';
import { ask } from '@/lib/ask';
import { useMe } from '@/lib/data';
import { goBack } from '@/lib/links';
import { notify } from '@/lib/notice';
import { checkPassword } from '@/lib/validate';

export default function ChangePassword() {
  const form = useForm({ password: '', new_password: '' });
  const navigation = useNavigation();
  const me = useMe().data;

  function submit() {
    const fine = form.check({
      password: form.values.password ? undefined : 'Enter the password you use now.',
      new_password: checkPassword(form.values.new_password),
    });
    if (!fine) return;
    form.send(
      async () => {
        await changePassword(form.values);
        // They may have left while it was being saved.
        if (navigation.isFocused()) goBack();
        notify('Your password is changed.');
      },
      ({ status }) => (status === 403 ? 'password' : status === 400 ? 'new_password' : undefined),
    );
  }

  async function reset() {
    const sure = await ask({
      title: 'Log out and reset your password?',
      text: "This logs you out. Then we'll email you a code to make a new password.",
      yes: 'Log out',
    });
    if (!sure) return;
    passEmail(me?.email);
    logOut('/forgot');
  }

  return (
    <Screen title="Change password">
      <Text>You stay logged in here. Any other phone will have to log in again.</Text>
      <SendForm form={form} title="Change password" onSend={submit}>
        <Field
          label="Current password"
          secureTextEntry
          autoCapitalize="none"
          autoComplete="current-password"
          maxLength={128}
          {...form.bind('password', 'new_password')}
        />
        <NewPassword label="New password" {...form.bind('new_password', submit)} />
      </SendForm>
      <Link title="Forgot your current password?" onPress={reset} />
    </Screen>
  );
}
