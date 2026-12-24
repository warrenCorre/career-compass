import { ScrollView, StyleSheet, View } from 'react-native';

import { Body, Button, Heading, Loading } from '@/components/ui';
import { getMe, logOut } from '@/lib/api';
import { useLoad } from '@/lib/hooks';

export default function Account() {
  const { data: me, error, retry } = useLoad(getMe);
  return (
    <ScrollView contentContainerStyle={styles.content}>
      {!me ? (
        <Loading error={error} retry={retry} />
      ) : (
        <View>
          <Heading>
            {me.first_name} {me.last_name}
          </Heading>
          <Body>@{me.username}</Body>
          <Body>{me.email}</Body>
        </View>
      )}
      <Button title="Log out" kind="outline" onPress={logOut} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 24, paddingTop: 8, gap: 28 },
});
