import { useLocalSearchParams, useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';
import { Share } from 'react-native';

import { Button, IconButton } from '@/components/button';
import { Segments } from '@/components/controls';
import { Screen } from '@/components/screen';
import { Empty, Loading } from '@/components/state';
import { Basis } from '@/features/results/basis';
import { Matches } from '@/features/results/matches';
import { ResultsShape, TopShape } from '@/features/results/shape';
import { Strengths } from '@/features/results/strengths';
import { shareText } from '@/lib/assessment';
import { useAssessment, useResults } from '@/lib/data';
import { openAssessment } from '@/lib/links';
import { notify } from '@/lib/notice';

const VIEWS = [
  { value: 'courses' as const, title: 'Courses' },
  { value: 'strengths' as const, title: 'Strengths' },
];

export default function Results() {
  const kept = useResults();
  if (!kept.data) {
    return (
      <Screen tab title="Your results" top={!kept.error && <TopShape />}>
        <Loading error={kept.error} retry={kept.retry}>
          <ResultsShape />
        </Loading>
      </Screen>
    );
  }
  // Starts again on the newest result after a new assessment.
  return <Shown key={kept.data[0]?.id} kept={kept} results={kept.data} />;
}

type ShownProps = {
  kept: ReturnType<typeof useResults>;
  results: NonNullable<ReturnType<typeof useResults>['data']>;
};

function Shown({ kept, results }: ShownProps) {
  const { course } = useLocalSearchParams<{ course?: string }>();
  const [id, setId] = useState<string>();
  const [view, setView] = useState<'courses' | 'strengths'>('courses');
  const { answered, label } = useAssessment();
  const navigation = useNavigation();
  const shown = results.find((result) => result.id === id) ?? results[0];

  // Another tab was chosen, so next time this one starts on the newest matches. Coming back from a
  // course or the list of results doesn't change what is shown.
  useEffect(
    () =>
      navigation.addListener('blur', () => {
        if (!navigation.getParent()?.isFocused()) return;
        setId(undefined);
        setView('courses');
      }),
    [navigation],
  );

  if (!shown) {
    return (
      <Screen tab title="Your results" refresh={kept}>
        <Empty
          title={answered ? "You're not done yet" : 'No results yet'}
          text={
            answered
              ? 'Your answers are kept. Finish the assessment to see the courses that fit you.'
              : 'Take the assessment to see which courses fit you, and why.'
          }
        >
          <Button title={label} onPress={() => openAssessment()} />
        </Empty>
      </Screen>
    );
  }

  const share = () =>
    Share.share({ message: shareText(shown.matches) }).catch(() => notify("Couldn't open sharing."));

  return (
    <Screen
      tab
      title="Your results"
      refresh={kept}
      actions={<IconButton icon="share" label="Share my matches" dark onPress={share} />}
      top={
        <>
          <Basis results={results} shown={shown} onPick={setId} />
          <Segments options={VIEWS} value={view} onChange={setView} />
        </>
      }
    >
      {view === 'courses' ? (
        <Matches kept={kept} result={shown} newest={shown === results[0]} from={course} />
      ) : (
        <Strengths kept={kept} skills={shown.skills} />
      )}
    </Screen>
  );
}
