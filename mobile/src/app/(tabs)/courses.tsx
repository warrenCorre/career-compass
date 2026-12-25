import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';

import { Segments } from '@/components/controls';
import { Screen } from '@/components/screen';
import { FieldGrid } from '@/features/courses/field-grid';
import { Found } from '@/features/courses/found';
import { Saved } from '@/features/courses/saved';
import { SearchBar, useSearch } from '@/features/courses/search-bar';
import { useCategories, useSaved } from '@/lib/data';

type View = 'fields' | 'saved';

export default function Courses() {
  const view: View =
    useLocalSearchParams<{ view?: string }>().view === 'saved' ? 'saved' : 'fields';
  const setView = (next: View) => router.setParams({ view: next });
  const { text, setText, typed, searching } = useSearch();
  const fields = useCategories();
  const saved = useSaved();
  const [visit, setVisit] = useState(0);
  const navigation = useNavigation();

  // Another tab was chosen, so next time this one starts fresh. Coming back from a course doesn't.
  useEffect(
    () =>
      navigation.addListener('blur', () => {
        if (!navigation.getParent()?.isFocused()) return;
        setText('');
        setVisit((n) => n + 1);
      }),
    [navigation, setText],
  );

  return (
    <Screen
      title="Courses"
      tab
      scroll={!searching}
      refresh={view === 'saved' ? saved : fields}
      top={
        <>
          <SearchBar text={text} onText={setText} />
          {!searching && (
            <Segments
              value={view}
              onChange={setView}
              options={[
                { value: 'fields', title: 'Fields' },
                {
                  value: 'saved',
                  title: saved.data?.length ? `Saved (${saved.data.length})` : 'Saved',
                },
              ]}
            />
          )}
        </>
      }
    >
      {searching ? (
        <Found typed={typed} onClear={() => setText('')} />
      ) : view === 'saved' ? (
        <Saved key={visit} onExplore={() => setView('fields')} />
      ) : (
        <FieldGrid />
      )}
    </Screen>
  );
}
