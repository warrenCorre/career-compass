import { router } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Bar, Shapes } from '@/components/shapes';
import { Body, Heading, Icon, Loading } from '@/components/ui';
import { getCategories, type Category } from '@/lib/api';
import { useLoad } from '@/lib/hooks';
import { photoOf } from '@/lib/photos';
import { colors, fonts } from '@/lib/theme';

/** Every field as a photo card. Students see it in a tab, and guests before they sign up. */
export function Fields() {
  const { data, error, retry } = useLoad(getCategories);
  return (
    <>
      <View style={styles.intro}>
        <Heading>Find Your True North</Heading>
        <Body style={styles.centered}>
          Pick a field to see its courses, the jobs they lead to and what those pay.
        </Body>
      </View>
      {!data ? (
        <Loading error={error} retry={retry}>
          <Shapes style={styles.shapes}>
            {Array.from({ length: 6 }, (_, i) => (
              <View key={i} style={styles.cell}>
                <Bar height={190} round={20} />
              </View>
            ))}
          </Shapes>
        </Loading>
      ) : (
        <View style={styles.grid}>
          {data.map((field, i) => (
            <FieldCard key={field.id} field={field} place={i} />
          ))}
        </View>
      )}
    </>
  );
}

function FieldCard({ field, place }: { field: Category; place: number }) {
  return (
    <Animated.View entering={FadeInDown.delay(place * 55).duration(380)} style={styles.cell}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${field.name}, ${field.courses.length} courses`}
        onPress={() => router.push({ pathname: '/field/[id]', params: { id: field.id } })}
        style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      >
        <Image source={photoOf(field.name)} style={styles.photo} resizeMode="cover" />
        <View style={styles.shade} />
        <View style={styles.icon}>
          <Icon name={field.icon} size={22} color={colors.white} />
        </View>
        <Text style={styles.name}>{field.name}</Text>
        <View style={styles.count}>
          <Text style={styles.countText}>{field.courses.length} courses</Text>
          <Icon name="arrow" size={16} color={colors.white} />
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  intro: { alignItems: 'center', gap: 6 },
  centered: { textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', margin: -6 },
  shapes: { flexDirection: 'row', flexWrap: 'wrap', margin: -6, gap: 0 },
  cell: { width: '50%', padding: 6 },
  card: {
    minHeight: 190,
    padding: 14,
    gap: 4,
    justifyContent: 'flex-end',
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: colors.greenDark,
  },
  pressed: { transform: [{ scale: 0.965 }] },
  photo: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  shade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(15, 23, 42, 0.65)' },
  icon: {
    width: 44,
    height: 44,
    marginBottom: 'auto',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  name: { marginTop: 12, fontFamily: fonts.bold, fontSize: 16, lineHeight: 21, color: colors.white },
  count: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  countText: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.white },
});
