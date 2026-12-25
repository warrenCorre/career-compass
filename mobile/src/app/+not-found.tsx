import { router } from 'expo-router';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { Empty } from '@/components/state';

export default function NotFound() {
  return (
    <Screen>
      <Empty icon="search" title="This page isn't here" text="The link may be old, or typed wrong.">
        <Button title="Go to the start" onPress={() => router.replace('/')} />
      </Empty>
    </Screen>
  );
}
