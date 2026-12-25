import { router } from 'expo-router';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { Empty } from '@/components/state';

export default function NotFound() {
  return (
    <Screen>
      <Empty title="This page isn't here.">
        <Button title="Go to the start" onPress={() => router.replace('/')} />
      </Empty>
    </Screen>
  );
}
