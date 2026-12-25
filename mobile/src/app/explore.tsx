import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Background } from '@/components/background';
import { Fields } from '@/components/fields';

/** What someone sees before they have an account. */
export default function Explore() {
  const { bottom } = useSafeAreaInsets();
  return (
    <View style={styles.screen}>
      <Background />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottom + 24 }]}>
        <Fields />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingHorizontal: 16, gap: 20 },
});
