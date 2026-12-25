import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Background } from '@/components/background';
import { Card, Level } from '@/components/card';
import { Bar, CardShape, Shapes } from '@/components/shapes';
import { Logo } from '@/components/logo';
import { Body, Button, Heading, Icon, Loading, Problem, Row } from '@/components/ui';
import { getCourse, getMe, getSaved } from '@/lib/api';
import { getResults, hasProgress, showDay, type CourseMatch } from '@/lib/assessment';
import { useLoad } from '@/lib/hooks';
import { colors, fonts } from '@/lib/theme';

const loadDashboard = async () => {
  const [me, results, started, saved] = await Promise.all([
    getMe(),
    getResults(),
    hasProgress(),
    getSaved(),
  ]);
  const best = results[0]?.matches[0];
  // The rest of the dashboard is still useful without the jobs.
  const course = best && (await getCourse(best.code).catch(() => undefined));
  return { me, results, started, saved, jobs: course?.jobs ?? [] };
};

const openCourse = (code: string) =>
  router.push({ pathname: '/course/[code]', params: { code } });

export default function Dashboard() {
  const { top } = useSafeAreaInsets();
  const focused = useIsFocused();
  const { data, error, retry, refresh, refreshing } = useLoad(loadDashboard);
  const latest = data?.results[0];

  return (
    <View style={styles.screen}>
      {focused && <StatusBar style="light" />}
      <Background />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            progressViewOffset={top}
            colors={[colors.green]}
            tintColor={colors.green}
          />
        }
      >
        <View style={[styles.header, { paddingTop: top + 14 }]}>
          <View style={styles.brand}>
            <Logo size={40} color={colors.white} needle={colors.green} />
            <View>
              <Text style={styles.brandName}>CareerCompass</Text>
              <Text style={styles.brandLine}>Navigate Your Future</Text>
            </View>
          </View>
          {!data && !error && (
            <Shapes style={styles.helloShape}>
              <Bar width="35%" style={styles.onGreen} />
              <Bar width="55%" height={28} style={styles.onGreen} />
              <Bar width="80%" style={styles.onGreen} />
            </Shapes>
          )}
          {data && (
            <Animated.View entering={FadeInDown.duration(350)} style={styles.hello}>
              <Text style={styles.greeting}>{latest ? 'Welcome back,' : 'Welcome,'}</Text>
              <Heading style={styles.name}>{data.me.first_name}!</Heading>
              <Text style={styles.greeting}>
                {latest
                  ? `Latest fields: ${latest.fields.join(' and ')}`
                  : 'Ready to find the course that fits you?'}
              </Text>
              {latest && (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push('/assessment')}
                  style={({ pressed }) => [styles.explore, pressed && styles.pressed]}
                >
                  <Icon name="compass" size={20} color={colors.white} />
                  <Text style={styles.exploreText}>
                    {data.started ? 'Continue the assessment' : 'Explore new paths'}
                  </Text>
                  <Icon name="arrow" size={18} color={colors.white} />
                </Pressable>
              )}
            </Animated.View>
          )}
        </View>

        <View style={styles.body}>
          {!data ? (
            <Loading error={error} retry={retry}>
              <Shapes>
                <CardShape lines={2} />
                <CardShape />
                <CardShape />
              </Shapes>
            </Loading>
          ) : (
            <>
              {!!error && <Problem message={error} />}
              {latest ? (
                <>
                  <View style={styles.stats}>
                    <Stat icon="AcademicCapIcon" value={latest.matches.length} label="Matches" look="green" />
                    <Stat icon="bookmark" value={data.saved.length} label="Saved" look="blue" />
                    <Stat icon="history" value={data.results.length} label="Assessments" look="gold" />
                  </View>
                  <Best match={latest.matches[0]} />
                  <Card icon="star" title="Other matches" place={2}>
                    {latest.matches.slice(1, 4).map((match, i) => (
                      <Pressable
                        key={match.code}
                        accessibilityRole="button"
                        onPress={() => openCourse(match.code)}
                        style={({ pressed }) => [styles.line, i > 0 && styles.divider, pressed && styles.pressed]}
                      >
                        <View style={styles.lineText}>
                          <Text style={styles.lineTitle}>{match.name}</Text>
                          <Level level={match.level} />
                        </View>
                        <Icon name="chevron" size={22} color={colors.muted} />
                      </Pressable>
                    ))}
                    <Button title="See all my results" kind="text" onPress={() => router.navigate('/results')} />
                  </Card>
                  {data.jobs.length > 0 && (
                    <Card icon="work" tint={colors.blue} title="Jobs your best match can lead to" place={3}>
                      {data.jobs.slice(0, 3).map((job) => (
                        <View key={job.code} style={styles.job}>
                          <Text style={styles.lineTitle}>{job.title}</Text>
                          <Body numberOfLines={2} style={styles.small}>
                            {job.description}
                          </Body>
                        </View>
                      ))}
                      <Button
                        title="See jobs and pay"
                        kind="text"
                        onPress={() => openCourse(latest.matches[0].code)}
                      />
                    </Card>
                  )}
                </>
              ) : (
                <Card>
                  <View style={styles.empty}>
                    <Icon name="compass" size={64} color={colors.green} />
                    <Heading style={styles.emptyTitle}>Begin your course discovery</Heading>
                    <Body style={styles.centered}>
                      Say how much each sentence sounds like you. There are no wrong answers.
                    </Body>
                  </View>
                  <Button
                    title={data.started ? 'Continue the assessment' : 'Start the assessment'}
                    onPress={() => router.push('/assessment')}
                  />
                </Card>
              )}

              <Card icon="money" title="Plan for college" place={4}>
                <Row
                  icon="school"
                  title="Find a school"
                  detail="Colleges in every region, and which are free"
                  onPress={() => router.push('/schools')}
                />
                <View style={styles.divider}>
                  <Row
                    icon="money"
                    title="Pay for college"
                    detail="Free tuition and scholarships"
                    onPress={() => router.push('/aid')}
                  />
                </View>
              </Card>

              {data.saved.length > 0 && (
                <Card icon="bookmark" title="Saved courses" place={5}>
                  {data.saved.map((course, i) => (
                    <Pressable
                      key={course.code}
                      accessibilityRole="button"
                      onPress={() => openCourse(course.code)}
                      style={({ pressed }) => [styles.line, i > 0 && styles.divider, pressed && styles.pressed]}
                    >
                      <Text style={[styles.lineText, styles.lineTitle]}>{course.name}</Text>
                      <Icon name="chevron" size={22} color={colors.muted} />
                    </Pressable>
                  ))}
                </Card>
              )}

              {data.results.length > 1 && (
                <Card icon="history" title="Recent assessments" place={6}>
                  {data.results.slice(0, 3).map((result, i) => (
                    <View key={result.id} style={[styles.past, i > 0 && styles.divider]}>
                      <Text style={styles.lineTitle}>{result.matches[0].name}</Text>
                      <Body style={styles.small}>
                        {showDay(result.created_at)}, {result.fields.join(' and ')}
                      </Body>
                    </View>
                  ))}
                </Card>
              )}
            </>
          )}
        </View>
      </ScrollView>
      {/* Keeps the phone's clock readable once the green header has scrolled away. */}
      <View style={[styles.statusBar, { height: top }]} />
    </View>
  );
}

const looks = {
  green: [colors.green, colors.greenSoft],
  blue: [colors.blue, colors.blueSoft],
  gold: [colors.gold, colors.goldSoft],
};

type StatProps = { icon: string; value: number; label: string; look: keyof typeof looks };

function Stat({ icon, value, label, look }: StatProps) {
  const [color, backgroundColor] = looks[look];
  return (
    <Animated.View entering={FadeInDown.duration(350)} style={styles.stat} accessible>
      <View style={[styles.statIcon, { backgroundColor }]}>
        <Icon name={icon} size={22} color={color} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text numberOfLines={1} adjustsFontSizeToFit style={styles.statLabel}>
        {label}
      </Text>
    </Animated.View>
  );
}

function Best({ match }: { match: CourseMatch }) {
  return (
    <Card icon="trophy" tint={colors.amber} title="Your best match" place={1}>
      <Pressable
        accessibilityRole="button"
        onPress={() => openCourse(match.code)}
        style={({ pressed }) => [styles.best, pressed && styles.pressed]}
      >
        <View style={styles.bestIcon}>
          <Icon name="AcademicCapIcon" size={36} color={colors.green} />
        </View>
        <View style={styles.bestText}>
          <Level level={match.level} />
          <Heading style={styles.bestName}>{match.name}</Heading>
          {match.reasons.slice(0, 2).map(({ kind, text }) => (
            <View key={text} style={styles.reason}>
              <Icon name={kind === 'watch' ? 'info' : 'check'} size={18} color={colors.green} />
              <Body style={styles.reasonText}>{text}</Body>
            </View>
          ))}
        </View>
      </Pressable>
    </Card>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingBottom: 48 },
  statusBar: { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: colors.green },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    gap: 18,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    backgroundColor: colors.green,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  brandName: { fontFamily: fonts.heading, fontSize: 18, lineHeight: 23, color: colors.white },
  brandLine: { fontFamily: fonts.body, fontSize: 12, lineHeight: 16, color: colors.white },
  hello: { gap: 2 },
  helloShape: { gap: 8 },
  onGreen: { backgroundColor: 'rgba(255, 255, 255, 0.25)' },
  greeting: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21, color: colors.white },
  name: { fontSize: 28, lineHeight: 34, color: colors.white },
  explore: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 50,
    marginTop: 14,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  exploreText: { fontFamily: fonts.bold, fontSize: 16, color: colors.white },
  pressed: { opacity: 0.6 },
  body: { padding: 16, gap: 16 },
  stats: { flexDirection: 'row', gap: 10 },
  stat: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 6,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  statIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginBottom: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: { fontFamily: fonts.heading, fontSize: 22, lineHeight: 28, color: colors.ink },
  statLabel: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.muted },
  best: { flexDirection: 'row', gap: 14 },
  bestIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.greenSoft,
  },
  bestText: { flex: 1, gap: 6 },
  bestName: { fontSize: 20, lineHeight: 26 },
  reason: { flexDirection: 'row', gap: 6 },
  reasonText: { flex: 1, fontSize: 14, lineHeight: 20 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  lineText: { flex: 1, gap: 6 },
  lineTitle: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 21, color: colors.ink },
  divider: { borderTopWidth: 1, borderTopColor: colors.line },
  small: { fontSize: 14, lineHeight: 20 },
  job: { gap: 2, marginBottom: 10, padding: 14, borderRadius: 16, backgroundColor: colors.soft },
  past: { gap: 2, paddingVertical: 12 },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 24 },
  emptyTitle: { fontSize: 21, lineHeight: 27, textAlign: 'center' },
  centered: { textAlign: 'center' },
});
