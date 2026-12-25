import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CardShape, Shapes } from '@/components/shapes';
import { Body, Heading, LinkOut, Loading, Point } from '@/components/ui';
import { getAid } from '@/lib/api';
import { useLoad } from '@/lib/hooks';
import { colors, fonts } from '@/lib/theme';

const months =
  'January February March April May June July August September October November December'.split(' ');

export default function AidScreen() {
  const { bottom } = useSafeAreaInsets();
  const { data, error, retry } = useLoad(getAid);
  if (!data) {
    return (
      <View style={styles.content}>
        <Loading error={error} retry={retry}>
          <Shapes>
            <CardShape lines={5} />
            <CardShape lines={5} />
          </Shapes>
        </Loading>
      </View>
    );
  }
  const [year, month, day] = data.checked.split('-').map(Number);
  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottom + 24 }]}>
      <View style={styles.intro}>
        <Heading>Pay for college</Heading>
        <Body>Government programs that can lower what your family pays.</Body>
      </View>
      {data.programs.map((program) => (
        <View key={program.id} style={styles.program}>
          <Heading style={styles.name}>{program.name}</Heading>
          <Text style={styles.provider}>{program.provider}</Text>
          <Body style={styles.ink}>{program.gives}</Body>
          <Text style={styles.label}>Who it&apos;s for</Text>
          {program.who.map((line) => (
            <Point key={line} text={line} />
          ))}
          <Text style={styles.label}>When to apply</Text>
          <Body>{program.timing}</Body>
          {program.note && <Body>{program.note}</Body>}
          <LinkOut title="Open the official page" url={program.url} />
        </View>
      ))}
      <Body>
        Last checked on {months[month - 1]} {day}, {year}. Rules and dates change every year, so read
        the official page before you apply. A real government scholarship never asks you to pay to
        apply.
      </Body>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 24, paddingTop: 8, gap: 24 },
  intro: { gap: 4 },
  program: { gap: 8, paddingBottom: 24, borderBottomWidth: 1, borderBottomColor: colors.line },
  name: { fontSize: 22, lineHeight: 28 },
  provider: { fontFamily: fonts.body, fontSize: 14, color: colors.muted },
  ink: { color: colors.ink },
  label: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink, marginTop: 4 },
});
