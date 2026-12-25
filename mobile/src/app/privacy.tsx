import { StyleSheet, View } from 'react-native';

import { Panel } from '@/components/list';
import { Screen } from '@/components/screen';
import { Text } from '@/components/text';
import { space } from '@/lib/theme';

// Keep this the same as web/src/privacy.tsx.
const parts = [
  {
    title: 'What we keep',
    text: "Your name, age, username and email, a scrambled form of your password that we can't read, your assessment answers and results, and the courses you save.",
  },
  {
    title: 'On your phone',
    text: 'So that they work without signal, your name, age, username, email, results, saved courses and the pages you opened are also kept on your phone until you log out. An unfinished assessment stays, so that you can carry on.',
  },
  {
    title: 'Why',
    text: "To log you in, to show your matches, and to email you a code when you forget your password. We don't sell your details, show ads, or give your results to schools.",
  },
  {
    title: 'Who can see it',
    text: 'The people who run CareerCompass can see your name, age, username and email to help with your account. Their page shows results only as totals, not by student. To find problems, the server also notes which account asked for which page, and when. Reset codes are sent with Brevo, an email service, which gets your email address for that. The app never sends your details or your answers to an AI service.',
  },
  {
    title: 'Your choices',
    text: 'You can correct your details or delete your account under Profile. Deleting it removes your details, results and saved courses.',
  },
];

export default function Privacy() {
  return (
    <Screen title="Privacy">
      <Panel style={styles.parts}>
        {parts.map(({ title, text }) => (
          <View key={title} style={styles.part}>
            <Text kind="heading">{title}</Text>
            <Text>{text}</Text>
          </View>
        ))}
      </Panel>
    </Screen>
  );
}

const styles = StyleSheet.create({
  parts: { gap: space.xl },
  part: { gap: space.xs },
});
