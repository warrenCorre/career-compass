import { useEffect, useRef } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Group } from '@/components/list';
import { RowShapes } from '@/components/shapes';
import { Empty, Loading } from '@/components/state';
import { Text } from '@/components/text';
import { CourseRow } from '@/features/courses/course-row';
import { allCourses, searchCourses, type Listed } from '@/features/courses/search';
import { useCategories } from '@/lib/data';
import { colors, edge, space } from '@/lib/theme';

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
  const mixed = found.some(({ field }) => field !== found[0].field);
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
          <Text kind="small" tone="muted" accessibilityLiveRegion="polite">
            {found.length === 1 ? '1 course' : `${found.length} courses`}
            {!mixed && ` in ${found[0].field}`}
          </Text>
        ) : undefined
      }
      ListEmptyComponent={
        <Empty
          title={`Nothing found for "${typed}"`}
          text={`Try a shorter word, or a field such as Health. There are ${courses.length} courses here, so yours may not be one of them yet.`}
        >
          <Button title="Browse courses" kind="outline" onPress={onClear} />
        </Empty>
      }
      ItemSeparatorComponent={Divider}
      renderItem={({ item }) => (
        <Group>
          <CourseRow {...item} field={mixed ? item.field : undefined} />
        </Group>
      )}
    />
  );
}

const Divider = () => <View style={styles.divider} />;

const styles = StyleSheet.create({
  content: { flexGrow: 1, paddingHorizontal: edge, paddingTop: space.m },
  divider: { height: 1, marginRight: -edge, backgroundColor: colors.line },
});
