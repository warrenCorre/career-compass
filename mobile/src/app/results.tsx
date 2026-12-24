import { router } from 'expo-router';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Body, Button, Heading, Icon, Loading } from '@/components/ui';
import { getLatest, LEVELS, shareText, type CourseMatch } from '@/lib/assessment';
import { useLoad } from '@/lib/hooks';
import { colors, fonts } from '@/lib/theme';

export default function Results() {
  const { bottom } = useSafeAreaInsets();
  const { data, error, retry } = useLoad(getLatest);
  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottom + 24 }]}>
      {data === undefined ? (
        <Loading error={error} retry={retry} />
      ) : !data ? (
        <>
          <Heading>No results yet</Heading>
          <Button title="Start the assessment" onPress={() => router.replace('/assessment')} />
        </>
      ) : (
        <>
          <View style={styles.intro}>
            <Heading>Courses that fit you</Heading>
            <Body>From your answers about {data.fields.join(' and ')}.</Body>
          </View>
          {data.close_call && (
            <View style={styles.note}>
              <Body style={styles.noteText}>
                Your answers were very alike, so these courses are almost tied. Using more of the
                scale will give you a clearer result.
              </Body>
            </View>
          )}
          <View>
            {data.matches.map((match, i) => (
              <Match key={match.code} match={match} place={i + 1} />
            ))}
          </View>
          <Body>
            Use this as a guide, not a final answer. Talk it over with your family or your guidance
            counselor.
          </Body>
          <Button
            title="Share my matches"
            onPress={() => Share.share({ message: shareText(data.matches) }).catch(() => {})}
          />
          <Button
            title="Take it again"
            kind="outline"
            onPress={() => router.replace('/assessment')}
          />
        </>
      )}
    </ScrollView>
  );
}

function Match({ match, place }: { match: CourseMatch; place: number }) {
  const best = place === 1;
  const ink = best ? colors.white : colors.ink;
  const soft = best ? colors.greenSoft : colors.muted;
  return (
    <View style={[styles.match, best ? styles.best : styles.other]}>
      <Text style={[styles.level, { color: best ? colors.white : colors.green }]}>
        {place}. {LEVELS[match.level]}
      </Text>
      <Text style={[styles.name, best && styles.bestName, { color: ink }]}>{match.name}</Text>
      <Text style={[styles.field, { color: soft }]}>{match.field}</Text>
      {match.reasons.map(({ kind, text }) => (
        <View key={text} style={styles.reason}>
          <Icon name={kind === 'watch' ? 'info' : 'check'} size={18} color={soft} />
          <Text style={[styles.reasonText, { color: ink }]}>{text}</Text>
        </View>
      ))}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`See jobs and pay for ${match.name}`}
        hitSlop={8}
        onPress={() => router.push({ pathname: '/course/[code]', params: { code: match.code } })}
        style={({ pressed }) => [styles.more, pressed && styles.pressed]}
      >
        <Text style={[styles.moreText, { color: best ? colors.white : colors.green }]}>
          See jobs and pay
        </Text>
        <Icon name="chevron" size={20} color={best ? colors.white : colors.green} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 8, gap: 20 },
  intro: { gap: 4 },
  note: { padding: 16, borderRadius: 14, backgroundColor: colors.greenSoft },
  noteText: { color: colors.ink },
  match: { gap: 6 },
  best: { padding: 20, borderRadius: 18, backgroundColor: colors.green },
  other: { paddingVertical: 20, borderBottomWidth: 1, borderBottomColor: colors.line },
  level: { fontFamily: fonts.bold, fontSize: 14 },
  name: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 24 },
  bestName: { fontFamily: fonts.heading, fontSize: 24, lineHeight: 30 },
  field: { fontFamily: fonts.body, fontSize: 14, marginBottom: 4 },
  more: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingTop: 8 },
  moreText: { fontFamily: fonts.bold, fontSize: 15 },
  pressed: { opacity: 0.6 },
  reason: { flexDirection: 'row', gap: 8 },
  reasonText: { flex: 1, fontFamily: fonts.body, fontSize: 15, lineHeight: 21 },
});
