import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Section } from '@/components/list';
import { ReasonLine } from '@/components/match';
import { Text } from '@/components/text';
import { split } from '@/features/compare/same';
import { everyOne, Name, type Side } from '@/features/compare/side';
import { beside, edge, space } from '@/lib/theme';

export function Reasons({ courses }: { courses: Side[] }) {
  const known = courses.filter(({ fit }) => fit);
  if (!known.length) return null;
  const reasons = known.map(({ fit }) => fit!.reasons);
  if (reasons.every((list) => !list.length)) {
    return (
      <Section title="Why it fits you">
        <Text>Nothing about these courses stood out in your answers.</Text>
      </Section>
    );
  }
  return (
    <Section title="Why it fits you">
      <Lists
        courses={known}
        among={courses}
        lists={reasons}
        id={({ text }) => text}
        item={(reason) => <ReasonLine reason={reason} />}
        none="Nothing about it stood out in your answers."
        // Reasons start beside their dial, so the names do too.
        inset
      />
    </Section>
  );
}

export function Jobs({ courses }: { courses: Side[] }) {
  return (
    <Section title="Jobs it can lead to">
      <Lists
        courses={courses}
        among={courses}
        lists={courses.map(({ jobs }) => jobs)}
        id={({ code }) => code}
        item={({ title }) => <Text>{title}</Text>}
      />
    </Section>
  );
}

type ListsProps<T> = {
  courses: Side[];
  /** All the courses on the screen, to tell two with the same title apart. */
  among: Side[];
  /** One for each course. */
  lists: T[][];
  id: (item: T) => string;
  item: (item: T) => ReactNode;
  none?: string;
  inset?: boolean;
};

/** A list for each course. What is in all of them is said once, on top. */
function Lists<T>({ courses, among, lists, id, item, none, inset }: ListsProps<T>) {
  const { shared, own } = courses.length > 1 ? split(lists, id) : { shared: [], own: lists };
  // Reasons bring their own space.
  const list = !inset && styles.list;
  const show = (items: T[]) => items.map((one) => <View key={id(one)}>{item(one)}</View>);
  return (
    <View style={styles.lists}>
      {shared.length > 0 && (
        <View style={list}>
          <Text kind="strong" style={inset && styles.inset}>
            {everyOne(courses)}
          </Text>
          {show(shared)}
        </View>
      )}
      {courses.map((course, i) =>
        own[i].length || !shared.length ? (
          <View key={course.code} style={list}>
            <View style={inset && styles.inset}>
              <Name course={course} among={among} />
              {!own[i].length && none && <Text>{none}</Text>}
            </View>
            {show(own[i])}
          </View>
        ) : null,
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  lists: { gap: space.l },
  list: { gap: space.xs },
  inset: { marginLeft: beside - edge },
});
