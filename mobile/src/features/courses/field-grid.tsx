import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { FieldTile } from '@/components/photo';
import { Bar, Shapes } from '@/components/shapes';
import { Loading, Stale } from '@/components/state';
import { useCategories } from '@/lib/data';
import { radius, space } from '@/lib/theme';

/** Every field, two next to each other. */
export function FieldGrid() {
  const { data, at, error, retry } = useCategories();
  const width = Math.floor((useWindowDimensions().width - 2 * space.l - space.m) / 2);
  if (!data) {
    return (
      <Loading error={error} retry={retry}>
        <Shapes style={styles.grid}>
          {Array.from({ length: 8 }, (_, i) => (
            <Bar key={i} width={width} height={172} round={radius.m} />
          ))}
        </Shapes>
      </Loading>
    );
  }
  return (
    <>
      <Stale error={error} at={at} />
      <View style={styles.grid}>
        {data.map((field) => (
          <FieldTile key={field.id} field={field} width={width} />
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.m },
});
