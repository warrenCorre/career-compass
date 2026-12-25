import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Section } from '@/components/list';
import { FieldTile } from '@/components/photo';
import { Bar, Shapes } from '@/components/shapes';
import { Loading } from '@/components/state';
import { useCategories } from '@/lib/data';
import { radius, space } from '@/lib/theme';

const WIDTH = 168;

/** The fields as photos that scroll sideways, to the edges of the screen. */
export function FieldStrip() {
  const { data, error, retry } = useCategories();
  return (
    <Section
      title="Explore fields"
      action={{ title: 'See all', onPress: () => router.navigate({ pathname: '/courses', params: { view: 'fields' } }) }}
    >
      {data ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.strip}
          contentContainerStyle={styles.tiles}
        >
          {data.map((field) => (
            <FieldTile key={field.id} field={field} width={WIDTH} />
          ))}
        </ScrollView>
      ) : (
        <Loading error={error} retry={retry}>
          <View style={styles.shapes}>
            <Shapes style={styles.row}>
              {[0, 1, 2].map((i) => (
                <Bar key={i} width={WIDTH} height={172} round={radius.m} />
              ))}
            </Shapes>
          </View>
        </Loading>
      )}
    </Section>
  );
}

const styles = StyleSheet.create({
  strip: { marginHorizontal: -space.l },
  tiles: { gap: space.m, paddingHorizontal: space.l },
  shapes: { marginRight: -space.l, overflow: 'hidden' },
  row: { flexDirection: 'row', gap: space.m },
});
