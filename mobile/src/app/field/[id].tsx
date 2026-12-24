import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Body, Heading, Icon, Loading } from '@/components/ui';
import { getCategories } from '@/lib/api';
import { useLoad } from '@/lib/hooks';
import { colors, fonts } from '@/lib/theme';

export default function FieldScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { bottom } = useSafeAreaInsets();
  const { data, error, retry } = useLoad(getCategories);
  const category = data?.find((c) => String(c.id) === id);

  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottom + 24 }]}>
      {!category ? (
        <Loading error={data ? "We couldn't find that field." : error} retry={retry} />
      ) : (
        <>
          <Heading>{category.name}</Heading>
          <Body>{category.description}</Body>
          <View>
            {category.courses.map((course) => (
              <Pressable
                key={course.id}
                accessibilityRole="button"
                onPress={() =>
                  router.push({ pathname: '/course/[code]', params: { code: course.code } })
                }
                style={({ pressed }) => [styles.course, pressed && styles.pressed]}
              >
                <View style={styles.text}>
                  <Text style={styles.name}>{course.name}</Text>
                  <Text style={styles.code}>{course.code}</Text>
                </View>
                <Icon name="chevron" size={22} color={colors.muted} />
              </Pressable>
            ))}
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 24, paddingTop: 8, gap: 10 },
  course: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  pressed: { opacity: 0.6 },
  text: { flex: 1, gap: 2 },
  name: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22, color: colors.ink },
  code: { fontFamily: fonts.body, fontSize: 14, color: colors.muted },
});
