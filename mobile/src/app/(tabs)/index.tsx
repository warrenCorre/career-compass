import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Group, Row, Section } from '@/components/list';
import { BestMatch, MatchRow } from '@/components/match';
import { Bar, CardShape, Shapes } from '@/components/shapes';
import { Loading, Stale } from '@/components/state';
import { Continue } from '@/features/home/continue';
import { FieldStrip } from '@/features/home/field-strip';
import { Header } from '@/features/home/header';
import { SavedCourses } from '@/features/home/saved-courses';
import { StartPanel } from '@/features/home/start-panel';
import { useCategories, useMe, useResults, useSaved } from '@/lib/data';
import type { Assessment } from '@/lib/assessment';
import { colors, radius, space } from '@/lib/theme';

export default function Home() {
  const { top } = useSafeAreaInsets();
  const focused = useIsFocused();
  const me = useMe();
  const results = useResults();
  const saved = useSaved();
  const categories = useCategories();
  const parts = [me, results, saved, categories];
  const [refreshing, setRefreshing] = useState(false);
  const latest = results.data?.[0];

  async function refresh() {
    setRefreshing(true);
    await Promise.all(parts.map((part) => part.refresh()));
    setRefreshing(false);
  }

  return (
    <View style={styles.screen}>
      {focused && <StatusBar style="light" />}
      <ScrollView
        contentContainerStyle={styles.page}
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
        <Header name={me.data?.first_name} />
        <View style={styles.body}>
          {!results.data ? (
            <Loading error={results.error} retry={() => parts.forEach((part) => part.retry())}>
              <HomeShapes />
            </Loading>
          ) : (
            <>
              <Stale error={results.error} at={results.at} />
              {latest ? <Matches result={latest} /> : <StartPanel />}
              {!latest && <FieldStrip />}
            </>
          )}
          {(results.data || results.error) && (
            <>
              {/* Without either, one message above is enough. */}
              {(results.data || saved.data) && <SavedCourses />}
              <Section title="Plan for college">
                <Group>
                  <Row
                    icon="school"
                    title="Find a school"
                    detail="In every region, with free ones marked"
                    onPress={() => router.navigate('/schools')}
                  />
                  <Row
                    icon="money"
                    title="Pay for college"
                    detail="Free tuition and scholarships"
                    onPress={() => router.navigate('/aid')}
                  />
                </Group>
              </Section>
            </>
          )}
        </View>
      </ScrollView>
      {/* Keeps the phone's clock readable once the green header has scrolled away. */}
      <View style={[styles.statusBar, { height: top }]} />
    </View>
  );
}

function Matches({ result }: { result: Assessment }) {
  const [best, ...others] = result.matches;
  const top = result.matches.slice(0, 3);
  return (
    <>
      <Continue />
      <Section title="Your best match">
        <BestMatch match={best} />
      </Section>
      {others.length > 0 && (
        <Section
          title="Other matches"
          action={{ title: 'See all', onPress: () => router.navigate('/results') }}
        >
          <Group>
            {others.slice(0, 3).map((match) => (
              <MatchRow key={match.code} match={match} />
            ))}
            <Row
              icon="compare"
              title={`Compare your top ${top.length}`}
              onPress={() =>
                router.navigate({
                  pathname: '/compare',
                  params: { codes: top.map((match) => match.code).join(',') },
                })
              }
            />
          </Group>
        </Section>
      )}
    </>
  );
}

function HomeShapes() {
  return (
    <Shapes style={styles.shapes}>
      <Bar width="50%" height={24} />
      <View style={styles.cardShape}>
        <Bar height={128} round={0} />
        <View style={styles.cardLines}>
          <Bar width="30%" height={24} round={radius.s} />
          <Bar width="75%" height={24} />
          <Bar />
          <Bar width="60%" />
        </View>
      </View>
      <CardShape />
    </Shapes>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.page },
  page: { paddingBottom: space.xxl + space.l },
  body: { gap: space.xl, paddingHorizontal: space.l, paddingTop: space.xl },
  shapes: { gap: space.m },
  cardShape: { borderRadius: radius.m, overflow: 'hidden', backgroundColor: colors.white },
  cardLines: { gap: space.m, padding: space.l },
  statusBar: { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: colors.green },
});
