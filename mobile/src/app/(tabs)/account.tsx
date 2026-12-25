import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Group, Row } from '@/components/list';
import { Screen } from '@/components/screen';
import { Loading, Stale } from '@/components/state';
import { Text } from '@/components/text';
import { logOut } from '@/lib/api';
import { ask } from '@/lib/ask';
import { useAssessment, useMe } from '@/lib/data';
import { space } from '@/lib/theme';

export default function Profile() {
  const me = useMe();
  const { answered } = useAssessment();

  async function leave() {
    const kept = answered ? ' Your assessment answers stay on this phone.' : '';
    const sure = await ask({
      title: 'Log out?',
      text: `You'll need your password to log in again.${kept}`,
      yes: 'Log out',
    });
    if (sure) logOut();
  }

  return (
    <Screen
      tab
      title="Profile"
      refresh={me}
      head={
        <Text kind="strong" tone="white">
          {me.data ? `${me.data.first_name} ${me.data.last_name}` : ' '}
        </Text>
      }
    >
      <Stale error={me.error} at={me.at} />
      {me.error && !me.data && <Loading error={me.error} retry={me.retry} />}
      <View style={styles.rows}>
        <Group>
          <Row title="My details" onPress={() => router.navigate('/settings/details')} />
          <Row title="Change password" onPress={() => router.navigate('/settings/password')} />
          <Row title="Privacy" onPress={() => router.navigate('/privacy')} />
          <Row title="Log out" arrow={false} onPress={leave} />
          <Row title="Delete account" tone="danger" onPress={() => router.navigate('/settings/delete')} />
        </Group>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Rows have room of their own above the words.
  rows: { marginTop: -space.m },
});
