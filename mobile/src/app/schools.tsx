import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { SearchField } from '@/components/input';
import { Group, Section } from '@/components/list';
import { Screen } from '@/components/screen';
import { RowShapes } from '@/components/shapes';
import { Loading } from '@/components/state';
import { chooseRegion, RegionPicker, RegionRows, useRegion } from '@/features/plan/region';
import { SchoolList } from '@/features/plan/school-list';
import { useSchools } from '@/features/plan/use-schools';
import type { SchoolQuery } from '@/lib/api';
import { space } from '@/lib/theme';

export default function Schools() {
  const region = useRegion();
  // The phone knows in a moment.
  if (region === undefined) return <Screen title="Find a school" />;
  return <Finder chosen={region} />;
}

/** `chosen` is null until they pick a region. */
function Finder({ chosen }: { chosen: string | null }) {
  const params = useLocalSearchParams<{ type?: SchoolQuery['type'] }>();
  const [type, setType] = useState(params.type);
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');
  // For what they search now. The region they chose comes back after it.
  const [everywhere, setEverywhere] = useState(false);
  const region = (!everywhere && chosen) || '';
  const query = useMemo(() => ({ search, region, type }), [search, region, type]);
  const result = useSchools(query);
  const { found, error, retry } = result;
  const typed = text.trim();

  // Wait until they stop typing.
  useEffect(() => {
    if (typed === search) return;
    const timer = setTimeout(() => setSearch(typed), 400);
    return () => clearTimeout(timer);
  }, [typed, search]);

  const change = (next: string) => {
    setText(next);
    if (!next.trim()) setEverywhere(false);
  };
  const pick = (next: string) => {
    setEverywhere(false);
    chooseRegion(next);
  };

  const asking = chosen === null && !typed;
  return (
    <Screen
      title="Find a school"
      scroll={asking}
      top={
        <>
          <SearchField label="School or city" value={text} onChangeText={change} maxLength={100} />
          {asking ? (
            <View style={styles.under} />
          ) : (
            <RegionPicker regions={found?.regions} value={region} onPick={pick} />
          )}
        </>
      }
    >
      {asking ? (
        <Section title="Where do you want to study?">
          {found ? (
            <Group>
              <RegionRows regions={found.regions} onPick={pick} />
            </Group>
          ) : (
            <Loading error={error} retry={retry}>
              <RowShapes count={8} />
            </Loading>
          )}
        </Section>
      ) : (
        <SchoolList
          result={result}
          query={query}
          typing={typed !== search}
          onType={setType}
          onEverywhere={() => setEverywhere(true)}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  under: { height: space.l },
});
