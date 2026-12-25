import { router, useLocalSearchParams } from 'expo-router';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Fit } from '@/components/fit';
import { Bar, Shapes } from '@/components/shapes';
import { Body, Heading, Icon, Loading } from '@/components/ui';
import { getCategories } from '@/lib/api';
import { useLoad } from '@/lib/hooks';
import { photoOf } from '@/lib/photos';
import { colors, fonts } from '@/lib/theme';

export default function FieldScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { bottom } = useSafeAreaInsets();
  const { data, error, retry } = useLoad(getCategories);
  const category = data?.find((c) => String(c.id) === id);

  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottom + 24 }]}>
      {!category ? (
        <Loading error={data ? "We couldn't find that field." : error} retry={retry}>
          <Shapes style={styles.shapes}>
            <Bar height={170} round={24} />
            <Bar width="60%" height={30} style={styles.titleShape} />
            <Bar width="90%" />
            <Bar height={320} round={22} style={styles.titleShape} />
          </Shapes>
        </Loading>
      ) : (
        <>
          <View style={styles.banner}>
            <Image source={photoOf(category.name)} style={styles.photo} resizeMode="cover" />
          </View>
          <View style={styles.icon}>
            <Icon name={category.icon} size={34} color={colors.green} />
          </View>
          <Heading style={styles.centered}>{category.name}</Heading>
          <Body style={styles.centered}>{category.description}</Body>
          <Text style={styles.count}>{category.courses.length} courses</Text>
          <View style={styles.list}>
            {category.courses.map((course, i) => (
              <Pressable
                key={course.id}
                accessibilityRole="button"
                onPress={() =>
                  router.push({ pathname: '/course/[code]', params: { code: course.code } })
                }
                style={({ pressed }) => [
                  styles.course,
                  i > 0 && styles.divider,
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.text}>
                  <Text style={styles.name}>{course.name}</Text>
                  <Text style={styles.code}>{course.code}</Text>
                </View>
                <Icon name="chevron" size={22} color={colors.muted} />
              </Pressable>
            ))}
          </View>
          <View style={styles.fit}>
            <Fit field={category.name} />
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, gap: 10 },
  banner: { height: 170, borderRadius: 24, overflow: 'hidden', backgroundColor: colors.greenDark },
  photo: { width: '100%', height: '100%' },
  icon: {
    width: 76,
    height: 76,
    marginTop: -48,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 38,
    borderWidth: 4,
    borderColor: colors.white,
    backgroundColor: colors.greenSoft,
  },
  shapes: { alignItems: 'center' },
  titleShape: { marginTop: 12 },
  centered: { textAlign: 'center' },
  count: {
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    overflow: 'hidden',
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.greenDark,
    backgroundColor: colors.greenSoft,
  },
  list: {
    marginTop: 8,
    paddingHorizontal: 18,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  fit: { marginTop: 8 },
  course: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
  },
  divider: { borderTopWidth: 1, borderTopColor: colors.line },
  pressed: { opacity: 0.6 },
  text: { flex: 1, gap: 2 },
  name: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22, color: colors.ink },
  code: { fontFamily: fonts.body, fontSize: 14, color: colors.muted },
});
