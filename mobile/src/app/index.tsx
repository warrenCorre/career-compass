import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Logo } from '@/components/logo';
import { Body, Button, Heading, Icon, Loading, Row } from '@/components/ui';
import { getCategories, getMe, getSaved } from '@/lib/api';
import { getLatest, hasProgress } from '@/lib/assessment';
import { useLoad } from '@/lib/hooks';
import { colors, fonts } from '@/lib/theme';

const loadHome = async () => {
  const [me, categories, latest, started, saved] = await Promise.all([
    getMe(),
    getCategories(),
    getLatest(),
    hasProgress(),
    getSaved(),
  ]);
  return { me, categories, best: latest?.matches[0], started, saved };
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
          {data.saved.length > 0 && (
            <>
              <Heading style={styles.section}>Saved courses</Heading>
              <View style={styles.list}>
                {data.saved.map((course, i) => (
                  <View key={course.id} style={[styles.item, i > 0 && styles.divider]}>
                    <Row
                      icon="bookmark"
                      title={course.name}
                      detail={course.code}
                      onPress={() =>
                        router.push({ pathname: '/course/[code]', params: { code: course.code } })
                      }
                    />
                  </View>
                ))}
              </View>
            </>
          )}
          <Heading style={styles.section}>Plan for college</Heading>
          <View style={styles.list}>
            <View style={styles.item}>
              <Row
                icon="school"
                title="Find a school"
                detail="Colleges in every region, and which are free"
                onPress={() => router.push('/schools')}
              />
            </View>
            <View style={[styles.item, styles.divider]}>
              <Row
                icon="money"
                title="Pay for college"
                detail="Free tuition and scholarships"
                onPress={() => router.push('/aid')}
              />
            </View>
          </View>
          <View style={styles.intro}>
            <Heading style={styles.section}>Browse courses</Heading>
            <Body>
              Look through {total} courses in {data.categories.length} fields.
            </Body>
          </View>
          <View style={styles.list}>
            {data.categories.map((category, i) => (
              <View key={category.id} style={[styles.item, i > 0 && styles.divider]}>
                <Row
                  icon={category.icon}
                  title={category.name}
                  detail={`${category.courses.length} courses`}
                  onPress={() =>
                    router.push({ pathname: '/field/[id]', params: { id: category.id } })
                  }
                />
              </View>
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
  item: { paddingHorizontal: 14 },
  divider: { borderTopWidth: 1, borderTopColor: colors.line },
});
