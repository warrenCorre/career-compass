import { router } from 'expo-router';

import { Card } from '@/components/card';
import { Body, Button } from '@/components/ui';
import { useSession } from '@/lib/hooks';

/** The way from a field or a course to the assessment. Guests make an account first. */
export function Fit({ field }: { field: string }) {
  const { status } = useSession();
  if (status === 'signedIn') {
    return (
      <Button
        title="See if this fits me"
        onPress={() => router.push({ pathname: '/assessment', params: { field } })}
      />
    );
  }
  return (
    <Card icon="compass" title="Does this fit you?">
      <Body style={{ marginBottom: 16 }}>
        Answer some questions about what you like and do well. You need a free account, so that we
        can keep your results.
      </Body>
      <Button
        title="Create an account"
        onPress={() => router.push({ pathname: '/signup', params: { field } })}
      />
      <Button
        title="Log in"
        kind="text"
        onPress={() => router.push({ pathname: '/login', params: { field } })}
      />
    </Card>
  );
}
