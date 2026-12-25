import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Background } from '@/components/background';
import { Card, Level } from '@/components/card';
import { Bar, CardShape, Shapes } from '@/components/shapes';
import { Body, Button, Heading, Icon, Loading } from '@/components/ui';
import {
  dayLabels,
  getResults,
  groupSkills,
  shareText,
  type Assessment,
  type CourseMatch,
  type Skill,
} from '@/lib/assessment';
import { useLoad } from '@/lib/hooks';
import { colors, fonts } from '@/lib/theme';

export default function Results() {
  const { top } = useSafeAreaInsets();
  const { data, error, retry } = useLoad(getResults);
  return (
    <View style={styles.screen}>
      <Background />
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: top + 20 }]}>
        {!data ? (
          <Loading error={error} retry={retry}>
            <Shapes>
              <Bar width="70%" height={30} style={styles.titleShape} />
              <Bar height={52} round={26} />
              <CardShape />
              <CardShape />
            </Shapes>
          </Loading>
        ) : data.length === 0 ? (
          <Card>
            <View style={styles.empty}>
              <Icon name="results" size={56} color={colors.green} />
              <Heading style={styles.name}>No results yet</Heading>
              <Body style={styles.centered}>Take the assessment to see the courses that fit you.</Body>
            </View>
            <Button title="Start the assessment" onPress={() => router.push('/assessment')} />
          </Card>
        ) : (
          // Starts again on the newest result after a new assessment.
          <History key={data[0].id} results={data} />
        )}
      </ScrollView>
    </View>
  );
}

function History({ results }: { results: Assessment[] }) {
  const [id, setId] = useState(results[0].id);
  const shown = results.find((result) => result.id === id) ?? results[0];
  const [view, setView] = useState<'courses' | 'strengths'>('courses');
  const days = dayLabels(results.map((result) => result.created_at));
  return (
    <>
      <View style={styles.intro}>
        <Heading style={styles.centered}>Courses that fit you</Heading>
        <Body style={styles.centered}>From your answers about {shown.fields.join(' and ')}.</Body>
      </View>
      {results.length > 1 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          accessibilityLabel="Past assessments"
          style={styles.days}
          contentContainerStyle={styles.dayList}
        >
          {results.map((result, i) => {
            const on = result.id === shown.id;
            return (
              <Pressable
                key={result.id}
                accessibilityRole="radio"
                aria-checked={on}
                onPress={() => setId(result.id)}
                style={[styles.day, on && styles.dayOn]}
              >
                <Text style={[styles.dayText, on && styles.dayTextOn]}>
                  {i === 0 ? 'Latest' : days[i]}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}
      <View accessibilityRole="tablist" style={styles.views}>
        {(['courses', 'strengths'] as const).map((name) => (
          <Pressable
            key={name}
            accessibilityRole="tab"
            aria-selected={view === name}
            onPress={() => setView(name)}
            style={[styles.view, view === name && styles.viewOn]}
          >
            <Text style={[styles.dayText, view === name && styles.dayTextOn]}>
              {name === 'courses' ? 'Courses' : 'My strengths'}
            </Text>
          </Pressable>
        ))}
      </View>
      {view === 'courses' ? <Courses result={shown} /> : <Strengths skills={shown.skills} />}
      <Button title="Take it again" kind="outline" onPress={() => router.push('/assessment')} />
    </>
  );
}

function Strengths({ skills }: { skills: Skill[] }) {
  const groups = groupSkills(skills);
  return (
    <>
      {groups.length === 0 && (
        <Card>
          <Body>
            No skill stood out, because your answers were in the middle or lower for all of them. If
            some sound more like you than others, use more of the scale next time.
          </Body>
        </Card>
      )}
      {groups.map((group, i) => (
        <Card
          key={group.kind}
          icon={{ strength: 'star', enjoy: 'HeartIcon', able: 'check' }[group.kind]}
          tint={{ strength: colors.amber, enjoy: colors.green, able: colors.blue }[group.kind]}
          title={group.title}
          place={i}
        >
          <Body style={styles.small}>{group.detail}</Body>
          <View style={styles.skills}>
            {group.skills.map((label) => (
              <Text key={label} style={styles.skill}>
                {label[0].toUpperCase() + label.slice(1)}
              </Text>
            ))}
          </View>
        </Card>
      ))}
      <Body>
        This is what you said about yourself in this assessment. It isn&apos;t a test of your skills.
      </Body>
    </>
  );
}

function Courses({ result: shown }: { result: Assessment }) {
  return (
    <>
      {shown.close_call && (
        <View style={styles.note}>
          <Body style={styles.ink}>
            Your answers were very alike, so these courses are almost tied. Using more of the scale
            will give you a clearer result.
          </Body>
        </View>
      )}
      {shown.matches.map((match, i) => (
        <Match key={`${shown.id} ${match.code}`} match={match} place={i} />
      ))}
      <Body>
        Use this as a guide, not a final answer. Talk it over with your family or your guidance
        counselor.
      </Body>
      <Button
        title="Share these matches"
        onPress={() => Share.share({ message: shareText(shown.matches) }).catch(() => {})}
      />
    </>
  );
}

function Match({ match, place }: { match: CourseMatch; place: number }) {
  const best = place === 0;
  return (
    <Card
      icon={best ? 'trophy' : undefined}
      tint={colors.amber}
      title={best ? 'Your best match' : undefined}
      place={place}
    >
      <View style={styles.match}>
        <Level level={match.level} />
        <Heading style={styles.name}>{match.name}</Heading>
        <Body style={styles.small}>{match.field}</Body>
        {match.reasons.map(({ kind, text }) => (
          <View key={text} style={styles.reason}>
            <Icon
              name={kind === 'watch' ? 'info' : 'check'}
              size={18}
              color={kind === 'watch' ? colors.gold : colors.green}
            />
            <Body style={[styles.small, styles.ink, styles.reasonText]}>{text}</Body>
          </View>
        ))}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`See jobs and pay for ${match.name}`}
          hitSlop={8}
          onPress={() => router.push({ pathname: '/course/[code]', params: { code: match.code } })}
          style={({ pressed }) => [styles.more, pressed && styles.pressed]}
        >
          <Text style={styles.moreText}>See jobs and pay</Text>
          <Icon name="arrow" size={18} color={colors.green} />
        </Pressable>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 48, gap: 16 },
  intro: { gap: 4 },
  centered: { textAlign: 'center' },
  titleShape: { alignSelf: 'center' },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 24 },
  days: { marginHorizontal: -16, flexGrow: 0 },
  dayList: { flexGrow: 1, justifyContent: 'center', gap: 8, paddingHorizontal: 16 },
  day: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  dayOn: { borderColor: colors.green, backgroundColor: colors.green },
  dayText: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink },
  dayTextOn: { color: colors.white },
  views: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 26,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  view: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22 },
  viewOn: { backgroundColor: colors.green },
  skills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  skill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    overflow: 'hidden',
    fontFamily: fonts.bold,
    fontSize: 14,
    lineHeight: 20,
    color: colors.ink,
    backgroundColor: colors.greenSoft,
  },
  note: { padding: 16, borderRadius: 16, backgroundColor: colors.goldSoft },
  ink: { color: colors.ink },
  match: { gap: 6 },
  name: { fontSize: 20, lineHeight: 26 },
  small: { fontSize: 15, lineHeight: 21 },
  reason: { flexDirection: 'row', gap: 8 },
  reasonText: { flex: 1 },
  more: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 8 },
  moreText: { fontFamily: fonts.bold, fontSize: 15, color: colors.green },
  pressed: { opacity: 0.6 },
});
