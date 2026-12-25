import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Share } from 'react-native';

import { Button, IconButton } from '@/components/button';
import { Segments } from '@/components/controls';
import { Screen } from '@/components/screen';
import { Empty, Loading, Stale } from '@/components/state';
import { Basis } from '@/features/results/basis';
import { Matches } from '@/features/results/matches';
import { ResultsShape } from '@/features/results/shape';
import { Started } from '@/features/results/started';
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
      <Screen tab title="Results">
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
  const shown = results.find((result) => result.id === id) ?? results[0];

  if (!shown) {
    return (
      <Screen tab title="Results" refresh={kept}>
        <Stale error={kept.error} at={kept.at} />
        <Empty
          icon="results"
          title={answered ? "You're not done yet" : 'No results yet'}
          text={
            answered
              ? 'Your answers are kept. Finish the assessment to see the courses that fit you.'
              : 'Answer some short questions about what you enjoy and do well. Then you see the courses that fit you, and why.'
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
      title="Results"
      refresh={kept}
      actions={<IconButton icon="share" label="Share my matches" onPress={share} />}
    >
      <Stale error={kept.error} at={kept.at} />
      <Basis results={results} shown={shown} onPick={setId} />
      {course && shown === results[0] && <Started code={course} result={shown} />}
      <Segments options={VIEWS} value={view} onChange={setView} />
      {view === 'courses' ? <Matches result={shown} /> : <Strengths skills={shown.skills} />}
      <Button title={label} kind="text" onPress={() => openAssessment()} />
    </Screen>
  );
}
