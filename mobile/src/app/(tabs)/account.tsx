import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Sheet } from '@/components/controls';
import { Group, Row, Section } from '@/components/list';
import { Screen } from '@/components/screen';
import { Bar, Shapes } from '@/components/shapes';
import { Loading, Stale } from '@/components/state';
import { Text } from '@/components/text';
import { logOut, type User } from '@/lib/api';
import { useAssessment, useMe } from '@/lib/data';
import { colors, radius, space } from '@/lib/theme';

export default function Profile() {
  const me = useMe();
  const { answered } = useAssessment();
  const [leaving, setLeaving] = useState(false);

  return (
    <Screen tab title="Profile" refresh={me}>
      <Stale error={me.error} at={me.at} />
      {me.data ? (
        <Who me={me.data} />
      ) : (
        <Loading error={me.error} retry={me.retry}>
          <Shapes style={styles.who}>
            <Bar width={64} height={64} round={32} />
            <View style={styles.names}>
              <Bar width="60%" height={22} />
              <Bar width="80%" />
            </View>
          </Shapes>
        </Loading>
      )}
      <Section title="Your account">
        <Group>
          <Row icon="person" title="My details" onPress={() => router.navigate('/settings/details')} />
          <Row icon="lock" title="Change password" onPress={() => router.navigate('/settings/password')} />
          <Row icon="privacy" title="Privacy" onPress={() => router.navigate('/privacy')} />
        </Group>
      </Section>
      <Section title="Plan for college">
        <Group>
          <Row icon="school" title="Find a school" onPress={() => router.navigate('/schools')} />
          <Row icon="money" title="Pay for college" onPress={() => router.navigate('/aid')} />
        </Group>
      </Section>
      <Group>
        <Row icon="logout" title="Log out" onPress={() => setLeaving(true)} />
        <Row icon="delete" title="Delete account" tone="danger" onPress={() => router.navigate('/settings/delete')} />
      </Group>

      <Sheet title="Log out?" visible={leaving} onClose={() => setLeaving(false)}>
        <View style={styles.sheet}>
          <Text>
            You&apos;ll need your password to log in again.
            {answered > 0 && ' Your answers so far stay on this phone, so you can carry on then.'}
          </Text>
          <Button
            title="Log out"
            onPress={() => {
              setLeaving(false);
              logOut();
            }}
          />
        </View>
      </Sheet>
    </Screen>
  );
}

function Who({ me }: { me: User }) {
  return (
    <View style={styles.who}>
      <View style={styles.initials} aria-hidden>
        <Text kind="title" tone="white" maxFontSizeMultiplier={1.3}>
          {([...me.first_name][0] + [...me.last_name][0]).toUpperCase()}
        </Text>
      </View>
      <View style={styles.names}>
        <Text kind="title">
          {me.first_name} {me.last_name}
        </Text>
        <Text kind="small" tone="muted">
          @{me.username}
        </Text>
        <Text kind="small" tone="muted">
          {me.email}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  who: { flexDirection: 'row', alignItems: 'center', gap: space.l },
  initials: {
    width: 64,
    height: 64,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.green,
  },
  names: { flex: 1, gap: space.xs },
  sheet: { gap: space.xl, paddingHorizontal: space.xl },
});
