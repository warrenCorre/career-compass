import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { Bar, Shapes } from '@/components/shapes';
import { Empty, Loading } from '@/components/state';
import { Text } from '@/components/text';
import { ListShape } from '@/features/plan/list-shape';
import { SchoolRow } from '@/features/plan/school-row';
import { SchoolSearch } from '@/features/plan/school-search';
import { useSchools } from '@/features/plan/use-schools';
import { showDay } from '@/lib/assessment';
import type { School, SchoolQuery } from '@/lib/api';
import { colors, space } from '@/lib/theme';

const withCommas = (count: number) => String(count).replace(/\B(?=(\d{3})+$)/g, ',');

export default function Schools() {
  const { type } = useLocalSearchParams<{ type?: SchoolQuery['type'] }>();
  const { bottom } = useSafeAreaInsets();
  const [text, setText] = useState('');
  const [query, setQuery] = useState<SchoolQuery>({ search: '', region: '', type });
  const { found, ready, error, retry, more, loadMore } = useSchools(query);
  const [scrolled, setScrolled] = useState(false);
  const list = useRef<FlatList<School>>(null);
  const typed = text.trim();
  const current = ready && typed === query.search;

  // Wait until they stop typing.
  useEffect(() => {
    if (typed === query.search) return;
    const timer = setTimeout(() => setQuery((old) => ({ ...old, search: typed })), 400);
    return () => clearTimeout(timer);
  }, [typed, query.search]);

  useEffect(() => {
    if (ready) list.current?.scrollToOffset({ offset: 0, animated: false });
  }, [ready]);

  const showAll = () => {
    setText('');
    setQuery({ search: '', region: '' });
  };

  let content;
  if (error) {
    content = (
      <View style={styles.message}>
        <Loading error={error} retry={retry} />
      </View>
    );
  } else if (!found) {
    content = (
      <View style={styles.message}>
        <Shapes style={styles.shapes}>
          <Bar width="35%" height={20} />
          <ListShape rows={8} lines={1} />
        </Shapes>
      </View>
    );
  } else {
    const { schools, total, source, retrieved } = found;
    content = (
      <FlatList
        ref={list}
        data={schools}
        keyExtractor={(school, i) => `${i} ${school.name}`}
        renderItem={({ item, index }) => (
          <SchoolRow school={item} first={index === 0} last={index === schools.length - 1} />
        )}
        onEndReached={() => more !== 'failed' && loadMore()}
        onEndReachedThreshold={0.6}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        scrollEventThrottle={32}
        onScroll={({ nativeEvent }) => setScrolled(nativeEvent.contentOffset.y > 4)}
        style={[styles.listFrame, scrolled && styles.scrolled, !current && styles.old]}
        contentContainerStyle={[styles.list, { paddingBottom: bottom + space.xxl }]}
        ListHeaderComponent={
          total > 0 ? (
            <View style={styles.count}>
              <Text kind="strong" accessibilityLiveRegion="polite">
                {current ? `${withCommas(total)} ${total === 1 ? 'school' : 'schools'}` : 'Searching...'}
              </Text>
              <Text kind="small" tone="muted">
                Ask the school if it offers your course this year.
              </Text>
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          <Empty
            icon="search"
            title="No schools found"
            text="Try a shorter name, the city, or another region."
          >
            <Button title="Show all schools" kind="outline" onPress={showAll} />
          </Empty>
        }
        ListFooterComponent={
          more === 'failed' ? (
            <View style={styles.footer}>
              <Text kind="small" tone="danger" center>
                Couldn&apos;t load more schools.
              </Text>
              <Button title="Try again" kind="text" onPress={loadMore} />
            </View>
          ) : schools.length < total ? (
            <ActivityIndicator color={colors.green} style={styles.footer} />
          ) : total > 0 ? (
            <Text kind="small" tone="muted" style={styles.footer}>
              From the {source.name} of the {source.publisher}, read on{' '}
              {showDay(`${retrieved}T00:00`)}.
            </Text>
          ) : undefined
        }
      />
    );
  }

  return (
    <Screen
      title="Find a school"
      scroll={false}
      top={
        <SchoolSearch
          text={text}
          onText={setText}
          query={query}
          onQuery={(change) => setQuery((old) => ({ ...old, ...change }))}
          regions={found?.regions}
        />
      }
    >
      {content}
    </Screen>
  );
}

const styles = StyleSheet.create({
  message: { paddingHorizontal: space.l },
  shapes: { gap: space.m, paddingTop: space.xs },
  listFrame: { borderTopWidth: 1, borderTopColor: colors.page },
  scrolled: { borderTopColor: colors.line },
  list: { paddingHorizontal: space.l },
  old: { opacity: 0.4 },
  count: { gap: 2, paddingTop: space.xs, paddingBottom: space.m },
  footer: { paddingTop: space.xl },
});
