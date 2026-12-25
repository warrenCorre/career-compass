import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Panel, Section } from '@/components/list';
import { Level, ReasonLine } from '@/components/match';
import { Text } from '@/components/text';
import { showDay } from '@/lib/assessment';
import { useAssessment, useFit, useResults } from '@/lib/data';
import { useSession } from '@/lib/hooks';
import { openAssessment } from '@/lib/links';
import { space } from '@/lib/theme';

/** `course` is a code. Login and sign up bring a guest back to what they were looking at. */
type From = { field: string; course?: string };

/** The button at the bottom for someone who has no result yet. */
export function FitButton({ field, course }: From) {
  const signedIn = useSession().status === 'signedIn';
  const { answered, label } = useAssessment();
  return signedIn ? (
    <Button
      title={answered ? label : 'See if this fits me'}
      onPress={() => openAssessment(field, course)}
    />
  ) : (
    <Button
      title="Create a free account"
      onPress={() => router.navigate({ pathname: '/signup', params: { field, course } })}
    />
  );
}

/** Whether to show `FitButton`. A student with a result has done the assessment already. */
export function useNoResult() {
  const signedOut = useSession().status === 'signedOut';
  const results = useResults().data;
  return signedOut || results?.length === 0;
}

/** Says why there is no match to show, and what to do about it. */
export function FitNote({ field, course }: From) {
  const signedIn = useSession().status === 'signedIn';
  const latest = useResults().data?.[0];
  if (signedIn && latest) {
    return (
      <Panel style={styles.note}>
        <Text kind="strong">You haven&apos;t answered questions about {field} yet</Text>
        <Text kind="small" tone="muted">
          Your answers pointed to {latest.fields.join(' and ')}.
        </Text>
        <View style={styles.link}>
          <Button title="Take it again" kind="text" onPress={() => openAssessment(field, course)} />
        </View>
      </Panel>
    );
  }
  return (
    <Panel look="soft" style={styles.note}>
      <Text kind="heading">Does this fit you?</Text>
      <Text>
        Answer short questions about what you like and do well, and see which courses fit you and
        why.
        {!signedIn && ' A free account keeps your results.'}
      </Text>
      {!signedIn && (
        <View style={styles.link}>
          <Button
            title="I have an account"
            kind="text"
            onPress={() => router.navigate({ pathname: '/login', params: { field, course } })}
          />
        </View>
      )}
    </Panel>
  );
}

/** How the course fits the student, or the way to find out. */
export function HowItFits({ field, course }: Required<From>) {
  const results = useResults().data;
  const { fit, result } = useFit(course, field);
  const signedIn = useSession().status === 'signedIn';
  if (signedIn && !results) return null;
  if (!result) return <FitNote field={field} course={course} />;
  return (
    <Section title="How it fits you">
      <Panel style={styles.fit}>
        {fit ? (
          <>
            <Level level={fit.level} />
            {result !== results?.[0] && (
              <Text kind="small" tone="muted">
                From an older result, {showDay(result.created_at)}
              </Text>
            )}
            {fit.reasons.map((reason) => (
              <ReasonLine key={reason.text} reason={reason} />
            ))}
          </>
        ) : (
          <Text kind="small" tone="muted">
            Your match for this course isn&apos;t loaded yet.
          </Text>
        )}
      </Panel>
    </Section>
  );
}

const styles = StyleSheet.create({
  note: { gap: space.s },
  link: { alignSelf: 'flex-start', marginLeft: -space.xl, marginVertical: -space.s },
  fit: { gap: space.m },
});
