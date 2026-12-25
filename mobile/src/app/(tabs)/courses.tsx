import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Background } from '@/components/background';
import { Fields } from '@/components/fields';

export default function Courses() {
  const { top } = useSafeAreaInsets();
  return (
    <View style={styles.screen}>
      <Background />
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: top + 20 }]}>
        <Fields />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 48, gap: 20 },
});
