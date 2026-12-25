import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Background } from '@/components/background';
import { Button } from '@/components/button';
import { Logo } from '@/components/logo';
import { Photo } from '@/components/photo';
import { Text } from '@/components/text';
import { colors, radius, space } from '@/lib/theme';

// Rows of fields, with how much of the width each photo gets.
const PHOTOS = [
  [
    { field: 'Hospitality & Tourism', share: 3 },
    { field: 'Health & Medical Science', share: 2 },
  ],
  [
    { field: 'Engineering', share: 2 },
    { field: 'Arts, Media, & Communication', share: 3 },
  ],
  [
    { field: 'Education', share: 3 },
    { field: 'Business & Management', share: 2 },
  ],
];

export default function Welcome() {
  const { top, bottom } = useSafeAreaInsets();
  return (
    <View style={styles.screen}>
      <Background />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: top + space.s, paddingBottom: bottom + space.s },
        ]}
      >
        <View style={styles.photos} aria-hidden>
          {PHOTOS.map((row, i) => (
            <View key={i} style={styles.row}>
              {row.map(({ field, share }) => (
                <Photo key={field} field={field} style={[styles.photo, { flex: share }]} />
              ))}
            </View>
          ))}
        </View>
        <View style={styles.text}>
          <View style={styles.name}>
            <Logo size={44} color={colors.green} needle={colors.white} />
            <Text kind="display" tone="green" style={styles.grow}>
              CareerCompass
            </Text>
          </View>
          <Text>Find the college course that fits what you like and what you&apos;re good at.</Text>
          <Text kind="small" tone="muted">
            You need to be at least 17 to make an account.
          </Text>
        </View>
        <View style={styles.actions}>
          <Button title="Find my course" onPress={() => router.navigate('/signup')} />
          <Button title="Look around" kind="outline" onPress={() => router.navigate('/explore')} />
          <Button title="Log in" kind="text" onPress={() => router.navigate('/login')} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.page },
  content: { flexGrow: 1, gap: space.xl, paddingHorizontal: space.l },
  // The photos run off the edges of the phone.
  photos: { flex: 1, minHeight: 160, gap: space.s, marginHorizontal: -space.xxl },
  row: { flex: 1, flexDirection: 'row', gap: space.s },
  photo: { height: '100%', borderRadius: radius.m },
  text: { gap: space.s },
  name: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  grow: { flex: 1 },
  actions: { gap: space.s },
});
