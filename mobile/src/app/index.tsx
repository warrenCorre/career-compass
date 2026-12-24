import { Link, router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Logo } from '@/components/logo';
import { Body, Button, Heading, Icon, Loading } from '@/components/ui';
import { getCategories, getMe } from '@/lib/api';
import { getLatest, hasProgress } from '@/lib/assessment';
import { useLoad } from '@/lib/hooks';
import { colors, fonts } from '@/lib/theme';

const loadHome = async () => {
  const [me, categories, latest, started] = await Promise.all([
    getMe(),
    getCategories(),
    getLatest(),
    hasProgress(),
  ]);
  return { me, categories, best: latest?.matches[0], started };
};

export default function Home() {
  const { top, bottom } = useSafeAreaInsets();
  const { data, error, retry } = useLoad(loadHome);
  const total = data?.categories.reduce((sum, c) => sum + c.courses.length, 0);

  return (
    <ScrollView
      contentContainerStyle={[styles.content, { paddingTop: top + 12, paddingBottom: bottom + 24 }]}
    >
      <View style={styles.bar}>
        <Logo size={40} color={colors.ink} needle={colors.background} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Account"
          hitSlop={6}
          onPress={() => router.push('/account')}
          style={({ pressed }) => [styles.account, pressed && styles.pressed]}
        >
          <Icon name="person" size={24} color={colors.green} />
        </Pressable>
      </View>

      {!data ? (
        <Loading error={error} retry={retry} />
      ) : (
        <>
          <Heading>Hi, {data.me.first_name}</Heading>
          <View style={styles.card}>
            {data.best ? (
              <>
                <Text style={styles.cardLabel}>Your best match</Text>
                <Heading style={styles.cardTitle}>{data.best.name}</Heading>
                <Button title="See my results" kind="light" onPress={() => router.push('/results')} />
              </>
            ) : (
              <>
                <Heading style={styles.cardTitle}>Find the course that fits you</Heading>
                <Text style={styles.cardText}>
                  Say how much each sentence sounds like you. There are no wrong answers.
                </Text>
              </>
            )}
            {(!data.best || data.started) && (
              <Button
                title={data.started ? 'Continue the assessment' : 'Start the assessment'}
                kind="light"
                onPress={() => router.push('/assessment')}
              />
            )}
          </View>
          <View style={styles.intro}>
            <Heading style={styles.section}>Browse courses</Heading>
            <Body>
              Look through {total} courses in {data.categories.length} fields.
            </Body>
          </View>
          <View style={styles.list}>
            {data.categories.map((category, i) => (
              <Link
                key={category.id}
                href={{ pathname: '/field/[id]', params: { id: category.id } }}
                asChild
              >
                <Pressable
                  accessibilityRole="button"
                  style={StyleSheet.flatten([styles.row, i > 0 && styles.divider])}
                >
                  <View style={styles.icon}>
                    <Icon name={category.icon} size={24} color={colors.green} />
                  </View>
                  <View style={styles.rowText}>
                    <Text style={styles.name}>{category.name}</Text>
                    <Text style={styles.count}>{category.courses.length} courses</Text>
                  </View>
                  <Icon name="chevron" size={22} color={colors.muted} />
                </Pressable>
              </Link>
            ))}
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, gap: 20 },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  account: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.greenSoft,
  },
  pressed: { opacity: 0.6 },
  card: { gap: 14, padding: 20, borderRadius: 18, backgroundColor: colors.green },
  cardLabel: { fontFamily: fonts.bold, fontSize: 14, color: colors.greenSoft },
  cardTitle: { fontSize: 24, lineHeight: 30, color: colors.white },
  cardText: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: colors.white },
  section: { fontSize: 22, lineHeight: 28 },
  intro: { gap: 4, marginTop: 8 },
  list: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14 },
  divider: { borderTopWidth: 1, borderTopColor: colors.line },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.greenSoft,
  },
  rowText: { flex: 1, gap: 2 },
  name: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22, color: colors.ink },
  count: { fontFamily: fonts.body, fontSize: 14, color: colors.muted },
});
