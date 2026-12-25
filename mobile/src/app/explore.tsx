import { router } from 'expo-router';

import { Button } from '@/components/button';
import { Group, Row, Section } from '@/components/list';
import { Screen } from '@/components/screen';
import { FieldGrid } from '@/features/courses/field-grid';
import { Found } from '@/features/courses/found';
import { SearchBar, useSearch } from '@/features/courses/search-bar';
import { useCategories } from '@/lib/data';

/** What someone sees before they have an account. */
export default function Explore() {
  const { text, setText, typed, searching } = useSearch();
  const fields = useCategories();
  return (
    <Screen
      title="Explore courses"
      actions={<Button title="Log in" kind="text" onPress={() => router.navigate('/login')} />}
      scroll={!searching}
      refresh={fields}
      top={<SearchBar text={text} onText={setText} />}
      footer={
        searching ? undefined : (
          <Button title="Find what fits me" onPress={() => router.navigate('/signup')} />
        )
      }
    >
      {searching ? (
        <Found typed={typed} onClear={() => setText('')} />
      ) : (
        <>
          <FieldGrid />
          <Section title="Plan for college">
            <Group>
              <Row
                icon="school"
                title="Find a school"
                detail="Colleges in every region, with free ones marked"
                onPress={() => router.navigate('/schools')}
              />
              <Row
                icon="money"
                title="Pay for college"
                detail="Free tuition and scholarships"
                onPress={() => router.navigate('/aid')}
              />
            </Group>
          </Section>
        </>
      )}
    </Screen>
  );
}
