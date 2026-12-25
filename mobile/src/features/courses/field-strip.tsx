import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { Photo } from '@/components/photo';
import { Bar, Shapes } from '@/components/shapes';
import { Loading, Stale } from '@/components/state';
import { Text } from '@/components/text';
import { Touch } from '@/components/touch';
import type { Category } from '@/lib/api';
import { useCategories } from '@/lib/data';
import { openField } from '@/lib/links';
import { colors, edge, space } from '@/lib/theme';

/** Height of a photo, as a share of its width. */
const SHAPE = 708 / 1236;
/** Where the best part of a photo is, from its top. A strip shows only a slice of it. */
const LOOK_AT: Record<string, number> = {
  Technology: 0.5,
  'Health & Medical Science': 0.28,
  Education: 0.62,
  Engineering: 0.35,
  'Arts, Media, & Communication': 0.45,
  'Social Sciences': 0.7,
  'Hospitality & Tourism': 0.45,
  'Business & Management': 0.42,
};

const STRIP = 80;
const GAP = 3;

export const count = ({ courses }: Category) => (courses.length === 1 ? '1 course' : `${courses.length} courses`);

type FieldPhotoProps = { field: Category; height: number; large?: boolean };

/** A field as its photo from side to side, with its name on a green plate. */
export function FieldPhoto({ field, height, large }: FieldPhotoProps) {
  const { name } = field;
  const { width } = useWindowDimensions();
  const tall = width * SHAPE;
  const above = Math.max(0, Math.min(tall - height, tall * (LOOK_AT[name] ?? 0.5) - height / 2));
  return (
    <View style={[styles.photo, { minHeight: height }]}>
      <Photo field={name} style={{ position: 'absolute', top: -above, width, height: tall }} />
      <View style={styles.plate}>
        <Text kind={large ? 'display' : 'heading'} tone="white" style={!large && width < 390 && styles.narrow}>
          {name}
        </Text>
        {!large && (
          <Text kind="small" tone="white">
            {count(field)}
          </Text>
        )}
      </View>
    </View>
  );
}

/** Every field with its photo. The only place where all the photos are together. */
export function FieldStrips() {
  const { data, at, error, retry } = useCategories();
  if (!data) {
    return (
      <Loading error={error} retry={retry}>
        <Shapes style={{ ...styles.strips, ...styles.flush }}>
          {Array.from({ length: 8 }, (_, i) => (
            <Bar key={i} height={STRIP} round={0} />
          ))}
        </Shapes>
      </Loading>
    );
  }
  return (
    <>
      <Stale error={error} at={at} />
      <View style={[styles.strips, !error && styles.flush]}>
        {data.map((field) => (
          <Touch
            key={field.id}
            accessibilityLabel={`${field.name}, ${count(field)}`}
            onPress={() => openField(field.id)}
            dark
          >
            <FieldPhoto field={field} height={STRIP} />
          </Touch>
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  strips: { gap: GAP, marginHorizontal: -edge },
  /** Right under the green header. */
  flush: { marginTop: -space.l },
  photo: { overflow: 'hidden', alignItems: 'flex-start', justifyContent: 'flex-end' },
  plate: {
    maxWidth: '85%',
    paddingLeft: edge,
    paddingRight: space.l,
    paddingVertical: space.s,
    backgroundColor: colors.green,
  },
  // The longest name stays on one line on a small phone.
  narrow: { fontSize: 18 },
});
