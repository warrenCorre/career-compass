import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Body, Heading } from '@/components/ui';

// Keep this the same as web/src/privacy.tsx.
const parts = [
  {
    title: 'What we keep',
    text: "Your name, age, username and email, a scrambled form of your password that we can't read, your assessment answers and results, and the courses you save.",
  },
  {
    title: 'Why',
    text: "To log you in, to show your matches, and to email you a code when you forget your password. We don't sell your details, show ads, or give your results to schools.",
  },
  {
    title: 'Who can see it',
    text: 'The people who run CareerCompass can see your name, age, username and email to help with your account. Their page shows results only as totals, not by student. Reset codes are sent with Brevo, an email service, which gets your email address for that. The app never sends your details or your answers to an AI service.',
  },
  {
    title: 'Your choices',
    text: 'You can correct your details or delete your account under Account. Deleting it removes your details, results and saved courses.',
  },
];

export default function Privacy() {
  const { bottom } = useSafeAreaInsets();
  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottom + 24 }]}>
      <Heading>Privacy</Heading>
      {parts.map(({ title, text }) => (
        <View key={title} style={styles.part}>
          <Heading style={styles.title}>{title}</Heading>
          <Body>{text}</Body>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 24, paddingTop: 8, gap: 22 },
  part: { gap: 6 },
  title: { fontSize: 20, lineHeight: 26 },
});
