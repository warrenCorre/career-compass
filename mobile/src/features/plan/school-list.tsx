import { useEffect, useRef } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Link } from '@/components/button';
import { Chip } from '@/components/controls';
import { Bar, RowShapes, Shapes } from '@/components/shapes';
import { Empty, Loading } from '@/components/state';
import { Text } from '@/components/text';
import type { School, SchoolQuery } from '@/lib/api';
import { showDay } from '@/lib/assessment';
import { colors, edge, space } from '@/lib/theme';
import { regionName } from './names';
import { SchoolRow } from './school-row';
import type { useSchools } from './use-schools';

const TYPES = [
  { value: 'state', title: 'State' },
  { value: 'local', title: 'Local' },
  { value: 'private', title: 'Private' },
] as const;

const withCommas = (count: number) => String(count).replace(/\B(?=(\d{3})+$)/g, ',');

/** What the types mean for the bill. Said once here, and not on every row. */
function tuition({ type, search }: SchoolQuery, first?: School) {
  if (type === 'private') return undefined;
  if (type === 'local') return 'Tuition is free if you qualify and CHED recognizes the college.';
  if (type || search) return 'Tuition at state schools is free if you qualify.';
  // CHED's list has no state schools in some regions.
  if (first?.type !== 'state') return undefined;
  return 'State schools come first, because tuition there is free if you qualify.';
}

type Props = {
  result: ReturnType<typeof useSchools>;
  query: SchoolQuery;
  /** They typed something that isn't searched yet. */
  typing: boolean;
  onType: (type: SchoolQuery['type']) => void;
  /** Search the same words in every region. */
  onEverywhere: () => void;
};

export function SchoolList({ result, query, typing, onType, onEverywhere }: Props) {
  const { found, ready, error, retry, more, loadMore } = result;
  const { bottom } = useSafeAreaInsets();
  const list = useRef<FlatList<School>>(null);
  const { type, search, region } = query;
  const current = ready && !typing;

  useEffect(() => {
    if (ready) list.current?.scrollToOffset({ offset: 0, animated: false });
  }, [ready]);

  if (error) {
    return (
      <View style={styles.message}>
        <Loading error={error} retry={retry} />
      </View>
    );
  }

  const types = (
    <View style={styles.types}>
      {TYPES.map(({ value, title }) => (
        <Chip
          key={value}
          title={title}
          on={type === value}
          onPress={() => onType(type === value ? undefined : value)}
        />
      ))}
    </View>
  );

  // Schools of another region say nothing about this one, so they don't stay until it is there.
  if (!found || found.query.region !== region || (search && !found.query.search)) {
    return (
      <View style={styles.message}>
        {types}
        <Shapes style={styles.countShape}>
          <Bar width="35%" height={20} />
        </Shapes>
        <RowShapes count={8} />
      </View>
    );
  }

  const { schools, total, source, retrieved } = found;
  const free = tuition(query, schools[0]);

  let footer;
  if (more === 'failed') {
    footer = (
      <View style={styles.footer}>
        <Text tone="danger" accessibilityRole="alert">
          Couldn&apos;t load more schools.
        </Text>
        <Button title="Try again" kind="outline" onPress={loadMore} />
      </View>
    );
  } else if (schools.length < total) {
    footer = <ActivityIndicator color={colors.green} style={styles.footer} />;
  } else if (total > 0) {
    footer = (
      <Text kind="small" tone="muted" style={styles.footer}>
        From the {source.name} of the {source.publisher}, read on {showDay(`${retrieved}T00:00`)}.
      </Text>
    );
  }

  return (
    <FlatList
      ref={list}
      data={schools}
      keyExtractor={(school, i) => `${i} ${school.name}`}
      renderItem={({ item }) => <SchoolRow school={item} />}
      onEndReached={() => more !== 'failed' && loadMore()}
      onEndReachedThreshold={0.6}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={{ paddingBottom: bottom + space.xxl }}
      ListHeaderComponent={
        <View style={styles.head}>
          {types}
          {total > 0 && (
            <View style={styles.about}>
              <Text kind="heading" accessibilityLiveRegion="polite">
                {current ? `${withCommas(total)} ${total === 1 ? 'school' : 'schools'}` : 'Searching...'}
              </Text>
              {free && <Text>{free}</Text>}
              <Text kind="small" tone="muted">
                Courses aren&apos;t listed, so ask the school.
              </Text>
              {!!search && !!region && (
                <View style={styles.everywhere}>
                  <Link title="Search all regions" onPress={onEverywhere} />
                </View>
              )}
            </View>
          )}
        </View>
      }
      ListEmptyComponent={
        <View style={styles.empty}>
          <Empty
            title={
              search
                ? region
                  ? `Not found in ${regionName(region)}`
                  : 'No school found'
                : `No ${type === 'local' ? 'local colleges' : `${type} schools`} listed in ${regionName(region)}`
            }
            text={`${search ? 'Try a shorter name, or the city. ' : ''}Some schools are missing from CHED's list.`}
          >
            {!!search && !!region && <Button title="Search all regions" kind="outline" onPress={onEverywhere} />}
            {type && <Button title="Show all types" kind="outline" onPress={() => onType(undefined)} />}
          </Empty>
        </View>
      }
      ListFooterComponent={footer}
    />
  );
}

const styles = StyleSheet.create({
  message: { paddingHorizontal: edge, paddingTop: space.l },
  types: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  countShape: { paddingTop: space.xl, paddingBottom: space.l },
  head: { gap: space.l, paddingHorizontal: edge, paddingTop: space.l },
  about: { gap: space.xs, paddingBottom: space.l },
  everywhere: { paddingTop: space.m },
  empty: { paddingHorizontal: edge },
  footer: { gap: space.m, paddingHorizontal: edge, paddingTop: space.l },
});
