import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button, Link } from '@/components/button';
import { SearchField } from '@/components/input';
import { Section } from '@/components/list';
import { Screen } from '@/components/screen';
import { Text } from '@/components/text';
import { FieldStrips } from '@/features/courses/field-strip';
import { Found } from '@/features/courses/found';
import { useSearch } from '@/features/courses/use-search';
import { useCategories } from '@/lib/data';
import { space } from '@/lib/theme';

/** What someone sees before they have an account. */
export default function Explore() {
  const { text, setText, typed, searching } = useSearch();
  const fields = useCategories();
  return (
    <Screen
      title="Browse courses"
      scroll={!searching}
      refresh={fields}
      top={
        <View style={styles.top}>
          <SearchField label="Course, code or field" value={text} onChangeText={setText} maxLength={80} autoCapitalize="none" />
        </View>
      }
    >
      {searching ? (
        <Found typed={typed} onClear={() => setText('')} />
      ) : (
        <>
          <FieldStrips />
          <Section title="Which ones fit you?">
            <Text>With a free account you can take the assessment, and see your matches and why they fit you.</Text>
            <View style={styles.account}>
              <Button title="Create account" onPress={() => router.navigate('/signup')} />
              <View style={styles.login}>
                <Text>Already have an account?</Text>
                <Link title="Log in" onPress={() => router.navigate('/login')} />
              </View>
            </View>
          </Section>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { paddingBottom: space.l },
  account: { gap: space.l, marginTop: space.s },
  login: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space.s },
});
