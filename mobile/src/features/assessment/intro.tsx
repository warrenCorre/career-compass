import { Button } from '@/components/button';
import { Text } from '@/components/text';
import { Frame } from '@/features/assessment/frame';
import { Page } from '@/features/assessment/page';

type Props = { from?: string; onBack: () => void; onStart: () => void };

/** What a student should know before the first question. */
export function Intro({ from, onBack, onStart }: Props) {
  return (
    <Frame onBack={onBack}>
      <Page
        title="Find the courses that fit you"
        action={<Button title="Start" kind="white" onPress={onStart} />}
      >
        <Text tone="white">
          About 50 short questions on what you enjoy and do well. It takes about 8 minutes.
        </Text>
        <Text tone="white">There are no wrong answers. You can stop any time and carry on later.</Text>
        {from && (
          <Text tone="white">
            The questions are about every field, not only {from}.
          </Text>
        )}
      </Page>
    </Frame>
  );
}
