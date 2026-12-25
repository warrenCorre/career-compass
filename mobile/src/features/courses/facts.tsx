import { StyleSheet, View } from 'react-native';

import { LinkOut } from '@/components/button';
import { Expandable } from '@/components/controls';
import { Group } from '@/components/list';
import { Peso, Text } from '@/components/text';
import type { CourseDetail } from '@/lib/api';
import { payIsAbout } from '@/lib/pay';
import { space } from '@/lib/theme';

/** What a student or parent wants to know first. Each fact opens to show what is behind it. */
export function CourseFacts({ pay, exam }: Pick<CourseDetail, 'pay' | 'exam'>) {
  return (
    <Group>
      {pay && <Pay pay={pay} />}
      {exam ? (
        <Expandable title="Board exam" detail={() => <Text>Yes, for {exam.name}</Text>}>
          <Text kind="small" tone="muted">
            After you graduate, you take the government&apos;s licensure exam for {exam.name}. The
            Professional Regulation Commission (PRC) holds it.
          </Text>
          <LinkOut title="See exam schedules at PRC" url={exam.url} />
        </Expandable>
      ) : (
        <View style={styles.fact}>
          <Text kind="strong">Board exam</Text>
          <Text>None in PRC&apos;s exam schedule</Text>
        </View>
      )}
    </Group>
  );
}

function Pay({ pay }: { pay: NonNullable<CourseDetail['pay']> }) {
  return (
    <Expandable
      title="Average monthly pay"
      detail={() => (
        <>
          <Text kind="title" tone="green" accessibilityRole="none">
            <Peso amount={pay.monthly} />
          </Text>
          <Text kind="small" tone="muted">
            {payIsAbout(pay.industry)} Not a starting salary.
          </Text>
        </>
      )}
    >
      {pay.industry && (
        <View style={styles.compare}>
          <Average of={pay.industry} amount={pay.monthly} />
          <Average of="All industries" amount={pay.monthly_all} />
        </View>
      )}
      <Text kind="small" tone="muted">
        This counts everyone in {pay.year}, in every kind of job, new and experienced, in
        workplaces with 10 or more people.
        {!pay.industry && ' It covers all industries, because this course leads to many of them.'}
      </Text>
    </Expandable>
  );
}

function Average({ of, amount }: { of: string; amount: number }) {
  return (
    <View style={styles.line}>
      <Text kind="small" style={styles.grow}>
        {of}
      </Text>
      <Text kind="strong">
        <Peso amount={amount} />
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fact: { gap: space.xs, padding: space.l },
  compare: { gap: space.s },
  line: { flexDirection: 'row', gap: space.l },
  grow: { flex: 1 },
});
