import { StyleSheet, View } from 'react-native';

import { LinkOut } from '@/components/button';
import { Expandable } from '@/components/controls';
import { Group, Section } from '@/components/list';
import { Peso, Text } from '@/components/text';
import type { CourseDetail } from '@/lib/api';
import { payIsAbout } from '@/lib/pay';
import { colors, edge, fonts, space } from '@/lib/theme';

export function BoardExam({ exam }: Pick<CourseDetail, 'exam'>) {
  return (
    <Section title="Board exam">
      {exam ? (
        <>
          <Text kind="strong">Yes, the {exam.name} board exam</Text>
          <Text kind="small" tone="muted">
            You take it after you graduate, to get your license. The Professional Regulation
            Commission (PRC) gives it.
          </Text>
          <LinkOut title="See exam dates at PRC" url={exam.url} />
        </>
      ) : (
        <>
          <Text kind="strong">No board exam found for this course</Text>
          <Text kind="small" tone="muted">
            We looked in the exam schedule of the Professional Regulation Commission (PRC). Ask the
            school to be sure.
          </Text>
        </>
      )}
    </Section>
  );
}

type PayProps = { pay: NonNullable<CourseDetail['pay']>; source: CourseDetail['sources'][number] };

export function Pay({ pay, source }: PayProps) {
  const { year, industry, monthly, monthly_all } = pay;
  return (
    <Section title={`Average monthly pay, ${year}`}>
      <View style={styles.amounts}>
        <Text style={styles.amount} maxFontSizeMultiplier={1.4}>
          <Peso amount={monthly} />
        </Text>
        {industry && (
          <View accessible style={styles.other}>
            <Text kind="small" tone="muted">
              All industries
            </Text>
            <Text style={styles.all} maxFontSizeMultiplier={1.4}>
              <Peso amount={monthly_all} />
            </Text>
          </View>
        )}
      </View>
      <Text>{payIsAbout(industry)}</Text>
      <Text kind="small" style={styles.not}>
        Not a starting salary. Not just this course.
      </Text>
      <View style={styles.more}>
        <Group>
          <Expandable title="About this number">
            <Text>
              It counts new and experienced workers in every kind of job, in workplaces with 10 or
              more people.
              {!industry && ' It covers every industry, because this course leads to many of them.'}
            </Text>
            {industry && <Text>The survey calls this industry “{industry}”.</Text>}
            <Text>
              From the {source.name}, by the {source.publisher}.
            </Text>
            <LinkOut title="See the survey" url={source.url} />
          </Expandable>
        </Group>
      </View>
    </Section>
  );
}

const styles = StyleSheet.create({
  // On a narrow phone with large text, the second amount goes under the first.
  amounts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    columnGap: space.l,
  },
  amount: { fontFamily: fonts.slab, fontSize: 40, lineHeight: 48 },
  other: { alignItems: 'flex-end' },
  all: { fontFamily: fonts.slab, fontSize: 20, lineHeight: 28 },
  not: { fontFamily: fonts.semi },
  more: {
    borderTopWidth: 1,
    borderTopColor: colors.line,
    marginTop: space.s,
    marginRight: -edge,
    paddingRight: edge,
  },
});
