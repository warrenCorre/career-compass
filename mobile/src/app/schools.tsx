import { useEffect, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CardShape, Shapes } from '@/components/shapes';
import { Body, Button, Field, Heading, Icon, LinkOut, Loading } from '@/components/ui';
import { getSchools, type School, type SchoolQuery, type Schools } from '@/lib/api';
import { colors, fonts } from '@/lib/theme';

const TYPES = { state: 'State', local: 'Local', private: 'Private' };
type Type = keyof typeof TYPES;

export default function SchoolsScreen() {
  const { bottom } = useSafeAreaInsets();
  const [text, setText] = useState('');
  const [query, setQuery] = useState<SchoolQuery>({ search: '', region: '' });
  const [picking, setPicking] = useState(false);
  const [found, setFound] = useState<Schools | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [more, setMore] = useState(false);

  // Wait until they stop typing.
  useEffect(() => {
    const timer = setTimeout(
      () => setQuery((old) => (old.search === text.trim() ? old : { ...old, search: text.trim() })),
      400,
    );
    return () => clearTimeout(timer);
  }, [text]);

  useEffect(() => {
    let active = true;
    getSchools(query).then(
      (result) => {
        if (!active) return;
        setFound(result);
        setError('');
      },
      (problem: Error) => active && setError(problem.message),
    );
    return () => {
      active = false;
    };
  }, [query, attempt]);

  async function loadMore() {
    if (more || !found || found.schools.length >= found.total) return;
    setMore(true);
    try {
      const next = await getSchools(query, found.schools.length);
      // Skip it if they changed the search while it was loading.
      setFound((now) => (now === found ? { ...now, schools: [...now.schools, ...next.schools] } : now));
    } catch {
      // Scrolling again tries again.
    }
    setMore(false);
  }

  const chooseType = (type: Type) =>
    setQuery((old) => ({ ...old, type: old.type === type ? undefined : type }));
  const chooseRegion = (region: string) => {
    setQuery((old) => ({ ...old, region }));
    setPicking(false);
  };

  if (picking && found) {
    return (
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottom + 24 }]}>
        <Heading>Choose a region</Heading>
        <View>
          {['', ...found.regions].map((region) => (
            <Pressable
              key={region}
              accessibilityRole="radio"
              aria-checked={region === query.region}
              onPress={() => chooseRegion(region)}
              style={({ pressed }) => [styles.region, pressed && styles.pressed]}
            >
              <Text style={styles.regionText}>{region || 'All regions'}</Text>
              {region === query.region && <Icon name="check" size={22} color={colors.green} />}
            </Pressable>
          ))}
        </View>
      </ScrollView>
    );
  }

  return (
    <FlatList
      data={found?.schools ?? []}
      keyExtractor={(school, i) => `${i} ${school.name}`}
      renderItem={({ item }) => <SchoolRow school={item} />}
      onEndReached={loadMore}
      onEndReachedThreshold={0.6}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[styles.list, { paddingBottom: bottom + 24 }]}
      ListHeaderComponent={
        <View style={styles.header}>
          <Heading>Find a school</Heading>
          <Field
            label="School or city"
            value={text}
            onChangeText={setText}
            autoCorrect={false}
            returnKeyType="search"
          />
          <Button
            title={query.region || 'Choose a region'}
            kind="outline"
            onPress={() => setPicking(true)}
            disabled={!found}
          />
          <View style={styles.types}>
            {(Object.keys(TYPES) as Type[]).map((type) => {
              const on = query.type === type;
              return (
                <Pressable
                  key={type}
                  accessibilityRole="checkbox"
                  aria-checked={on}
                  onPress={() => chooseType(type)}
                  style={[styles.type, on && styles.typeOn]}
                >
                  <Text style={[styles.typeText, on && styles.typeTextOn]}>{TYPES[type]}</Text>
                </Pressable>
              );
            })}
          </View>
          {error ? (
            <Loading error={error} retry={() => setAttempt((n) => n + 1)} />
          ) : !found ? (
            <Shapes>
              <CardShape lines={1} />
              <CardShape lines={1} />
              <CardShape lines={1} />
            </Shapes>
          ) : (
            <Body>
              {found.total === 0
                ? 'No schools match. Try a shorter name or another region.'
                : `${found.total} ${found.total === 1 ? 'school' : 'schools'}. Ask the school if it offers your course this year.`}
            </Body>
          )}
        </View>
      }
      ListFooterComponent={
        found && found.schools.length > 0 && found.schools.length >= found.total ? (
          <Text style={styles.source}>
            From the {found.source.name} of the {found.source.publisher}, read on {found.retrieved}.
          </Text>
        ) : undefined
      }
    />
  );
}

function SchoolRow({ school }: { school: School }) {
  return (
    <View style={styles.school}>
      <Text style={styles.name}>{school.name}</Text>
      <Text style={styles.place}>{school.address || school.region}</Text>
      {school.free_tuition ? (
        <Text style={styles.free}>State school: free tuition if you qualify</Text>
      ) : (
        school.type && (
          <Text style={styles.place}>
            {school.type === 'local'
              ? 'Local college: free tuition if CHED recognizes it'
              : 'Private school'}
          </Text>
        )
      )}
      {school.website && <LinkOut title="Visit website" url={school.website} />}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 24, paddingTop: 8, gap: 16 },
  list: { paddingHorizontal: 24, paddingTop: 8 },
  header: { gap: 16 },
  types: { flexDirection: 'row', gap: 8 },
  type: {
    flex: 1,
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  typeOn: { borderColor: colors.green, backgroundColor: colors.green },
  typeText: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  typeTextOn: { color: colors.white },
  region: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: 54,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  regionText: { flex: 1, fontFamily: fonts.bold, fontSize: 16, lineHeight: 22, color: colors.ink },
  pressed: { opacity: 0.6 },
  school: { gap: 4, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.line },
  name: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22, color: colors.ink },
  place: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21, color: colors.muted },
  free: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 21, color: colors.green },
  source: {
    paddingTop: 20,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 19,
    color: colors.muted,
  },
});
