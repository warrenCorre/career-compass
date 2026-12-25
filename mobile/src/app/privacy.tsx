import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Text } from '@/components/text';
import { space } from '@/lib/theme';

// The website says the same in web/src/privacy.tsx. Change a fact in both.
const parts = [
  {
    title: 'What we keep',
    text: [
      'Your name, age, username and email, your assessment answers and results, and the courses you save.',
      "Your password is kept in a scrambled form that we can't read.",
    ],
  },
  {
    title: 'Why',
    text: ['To log you in, to show your matches, and to email you a code when you forget your password.'],
  },
  {
    title: 'Who can see it',
    text: [
      'The people who run CareerCompass can see your name, age, username and email, to help with your account. Their page shows results only as totals, not by student.',
      'To find problems, the server also notes which account asked for which page, and when.',
      'Reset codes are sent with Brevo, an email service, which gets your email address for that.',
      'The app never sends your details or your answers to an AI service.',
    ],
  },
  {
    title: 'On your phone',
    text: [
      'Your name, age, username, email, results, saved courses and the pages you opened are also kept on your phone, so that they work without signal. Logging out removes them.',
      'An unfinished assessment stays, so that you can carry on. So does the region you chose in Find a school.',
    ],
  },
  {
    title: 'Your choices',
    text: [
      'You can correct your details or delete your account under Profile. Deleting it removes your details, results and saved courses.',
    ],
  },
];

export default function Privacy() {
  return (
    <Screen
      title="Privacy"
      head={
        <Text kind="title" tone="white">
          We don&apos;t sell your details, show ads or give schools your results.
        </Text>
      }
    >
      {parts.map(({ title, text }) => (
        <View key={title} style={styles.part}>
          <Text kind="heading">{title}</Text>
          {text.map((paragraph) => (
            <Text key={paragraph}>{paragraph}</Text>
          ))}
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  part: { gap: space.s },
});
