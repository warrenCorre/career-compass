import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button, Link } from '@/components/button';
import { Dial } from '@/components/dial';
import { ReasonLine } from '@/components/match';
import { Bar, Shapes } from '@/components/shapes';
import { Text } from '@/components/text';
import { LEVELS, showDay } from '@/lib/assessment';
import { useAssessment, useFit, useResults } from '@/lib/data';
import { useSession } from '@/lib/hooks';
import { useLate } from '@/lib/late';
import { openAssessment } from '@/lib/links';
import { beside, colors, edge, space } from '@/lib/theme';

/** `course` is a code. */
type Props = { field: string; course: string };

/** For a guest. Sign up and login bring them back to this course. */
export function JoinButton({ field, course }: Props) {
  return (
    <Button
      title="Create account"
      onPress={() => router.navigate({ pathname: '/signup', params: { field, course } })}
    />
  );
}

/** How the course fits the student, or the way to find out. */
export function HowItFits({ field, course }: Props) {
  const { data: results, error } = useResults();
  const { fit, result } = useFit(course, field);
  const signedIn = useSession().status === 'signedIn';
  if (signedIn && !results) return error ? null : <FitShapes />;
  if (!result) {
    return results?.length ? (
      <OtherFields fields={results[0].fields} field={field} course={course} />
    ) : (
      <NoAnswers field={field} course={course} />
    );
  }
  if (!fit) return <FitShapes />;
  return (
    <View style={styles.fit}>
      <View style={styles.level}>
        <View style={styles.dial}>
          <Dial points={fit.level} radius={34} />
        </View>
        <Text kind="title">{LEVELS[fit.level]} for you</Text>
        {result !== results?.[0] && (
          <Text kind="small" tone="muted">
            From your answers on {showDay(result.created_at)}
          </Text>
        )}
      </View>
      {fit.reasons.map((reason) => (
        <ReasonLine key={reason.text} reason={reason} />
      ))}
    </View>
  );
}

function OtherFields({ fields, field, course }: Props & { fields: string[] }) {
  const { answered, label } = useAssessment();
  return (
    <View style={styles.note}>
      <Text kind="heading">Your answers pointed to other&nbsp;fields</Text>
      <Text>
        Your matches are in {fields.join(' and ')}, so there is none to show for {field}.
      </Text>
      <Link
        title={answered ? label : 'Take the assessment again'}
        onPress={() => openAssessment(field, course)}
      />
    </View>
  );
}

/** A guest gets the button at the bottom of the page, so here only the reason for it. */
function NoAnswers({ field, course }: Props) {
  const signedIn = useSession().status === 'signedIn';
  const { label } = useAssessment();
  return (
    <View style={styles.ask}>
      <View style={styles.note}>
        <Text kind="title">Does this fit you?</Text>
        <Text>
          {signedIn ? 'Answer' : 'With a free account, you answer'} short questions about what you
          like and do well. Then you see which courses fit you, and&nbsp;why.
        </Text>
      </View>
      {signedIn && (
        // Not green, because saving the course is the main thing to do here.
        <Button title={label} kind="outline" onPress={() => openAssessment(field, course)} />
      )}
    </View>
  );
}

function FitShapes() {
  const late = useLate(8000);
  if (late) {
    return (
      <Text tone="muted">
        Your match for this course hasn&apos;t loaded. Open this page again to retry.
      </Text>
    );
  }
  return (
    <Shapes style={styles.shapes}>
      <View style={[styles.dial, styles.dialShape]} />
      <Bar width="60%" height={24} />
      <Bar width="90%" />
      <Bar width="75%" />
    </Shapes>
  );
}

const styles = StyleSheet.create({
  note: { gap: space.s },
  ask: { gap: space.l },
  fit: { gap: space.xs },
  // Text starts beside the dial, as in the reasons under it.
  level: { minHeight: 68, justifyContent: 'center', marginLeft: beside - edge },
  dial: { position: 'absolute', left: -beside, top: 0, bottom: 0, justifyContent: 'center' },
  shapes: { minHeight: 68, gap: space.m, paddingTop: 22, marginLeft: beside - edge },
  dialShape: {
    bottom: undefined,
    width: 34,
    height: 68,
    borderTopRightRadius: 34,
    borderBottomRightRadius: 34,
    backgroundColor: colors.shape,
  },
});
