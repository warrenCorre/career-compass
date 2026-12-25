import { useEffect, useRef } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Row } from '@/components/list';
import { CourseName } from '@/components/match';
import { Empty, Loading } from '@/components/state';
import { Text } from '@/components/text';
import { RowShapes } from '@/features/courses/shapes';
import { allCourses, knownCode, searchCourses, type Listed } from '@/features/courses/search';
import { useCategories } from '@/lib/data';
import { openCourse } from '@/lib/links';
import { colors, radius, space } from '@/lib/theme';

/** The courses that fit what is typed. */
export function Found({ typed, onClear }: { typed: string; onClear: () => void }) {
  const { data, error, retry } = useCategories();
  const { bottom } = useSafeAreaInsets();
  const list = useRef<FlatList<Listed>>(null);
  // The best match is on top, so a changed search starts there again.
  useEffect(() => list.current?.scrollToOffset({ offset: 0, animated: false }), [typed]);

  if (!data) {
    return (
      <View style={styles.content}>
        <Loading error={error} retry={retry}>
          <RowShapes />
        </Loading>
      </View>
    );
  }
  const courses = allCourses(data);
  const found = searchCourses(courses, typed);
  return (
    <FlatList
      ref={list}
      data={found}
      keyExtractor={(course) => course.code}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={[styles.content, { paddingBottom: bottom + space.xxl }]}
      ListHeaderComponent={
        found.length > 0 ? (
          <Text kind="small" tone="muted" accessibilityLiveRegion="polite" style={styles.count}>
            {found.length === 1 ? '1 course' : `${found.length} courses`}
          </Text>
        ) : undefined
      }
      ListEmptyComponent={
        <Empty
          icon="search"
          title={`Nothing found for "${typed}"`}
          text={`Try a shorter word, or a field such as Health or Education. We have ${courses.length} courses, so yours may not be here yet.`}
        >
          <Button title="See all fields" kind="outline" onPress={onClear} />
        </Empty>
      }
      renderItem={({ item, index }) => (
        <View
          style={[
            styles.row,
            index === 0 && styles.first,
            index === found.length - 1 && styles.last,
          ]}
        >
          {index > 0 && <View style={styles.divider} />}
          <Row
            photo={item.field}
            label={`${item.name}, ${item.field}`}
            title={<CourseName name={item.name} />}
            detail={
              <Text kind="small" tone="muted" numberOfLines={1}>
                {[knownCode(item.code), item.field].filter(Boolean).join(' · ')}
              </Text>
            }
            onPress={() => openCourse(item.code)}
          />
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    paddingHorizontal: space.l,
    paddingTop: space.s,
  },
  count: { marginBottom: space.s },
  row: { backgroundColor: colors.white, overflow: 'hidden' },
  first: { borderTopLeftRadius: radius.m, borderTopRightRadius: radius.m },
  last: { borderBottomLeftRadius: radius.m, borderBottomRightRadius: radius.m },
  divider: { height: 1, marginHorizontal: space.l, backgroundColor: colors.line },
});
