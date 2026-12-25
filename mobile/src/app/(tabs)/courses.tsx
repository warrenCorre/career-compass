import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Segments } from '@/components/controls';
import { SearchField } from '@/components/input';
import { Screen } from '@/components/screen';
import { FieldStrips } from '@/features/courses/field-strip';
import { Found } from '@/features/courses/found';
import { Saved } from '@/features/courses/saved';
import { useSearch } from '@/features/courses/use-search';
import { useCategories, useSaved } from '@/lib/data';
import { space } from '@/lib/theme';

type Shown = 'fields' | 'saved';

export default function Courses() {
  const shown: Shown = useLocalSearchParams<{ view?: string }>().view === 'saved' ? 'saved' : 'fields';
  const show = (view: Shown) => router.setParams({ view });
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
      refresh={shown === 'saved' ? saved : fields}
      top={
        <View style={searching ? styles.searching : styles.top}>
          <SearchField label="Course, code or field" value={text} onChangeText={setText} maxLength={80} autoCapitalize="none" />
          {!searching && (
            <Segments
              value={shown}
              onChange={show}
              options={[
                { value: 'fields', title: 'Fields' },
                { value: 'saved', title: saved.data?.length ? `Saved (${saved.data.length})` : 'Saved' },
              ]}
            />
          )}
        </View>
      }
    >
      {searching ? (
        <Found typed={typed} onClear={() => setText('')} />
      ) : shown === 'saved' ? (
        <Saved key={visit} onBrowse={() => show('fields')} />
      ) : (
        <FieldStrips />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { gap: space.xs },
  searching: { paddingBottom: space.l },
});
