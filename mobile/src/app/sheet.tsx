import { Redirect } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/button';
import { Text } from '@/components/text';
import { goBack } from '@/lib/links';
import { getSheet } from '@/lib/sheet';
import { colors, edge, space } from '@/lib/theme';

/** What `openSheet` shows. */
export default function SheetScreen() {
  const { bottom } = useSafeAreaInsets();
  const [sheet] = useState(getSheet);
  if (!sheet) return <Redirect href="/" />;
  const { title, content, long } = sheet;
  return (
    <View style={long ? styles.long : styles.short}>
      <View style={styles.top}>
        <Text kind="heading" style={styles.title}>
          {title}
        </Text>
        <IconButton icon="close" label="Close" onPress={goBack} />
      </View>
      {long ? (
        <ScrollView contentContainerStyle={{ paddingBottom: bottom + space.l }}>{content}</ScrollView>
      ) : (
        <View style={{ paddingBottom: bottom + space.l }}>{content}</View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  long: { flex: 1, backgroundColor: colors.white },
  short: { backgroundColor: colors.white },
  top: { flexDirection: 'row', alignItems: 'center', paddingLeft: edge, paddingRight: space.xs, paddingVertical: space.s },
  title: { flex: 1 },
});
