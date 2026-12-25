import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { BigName } from '@/components/match';
import { Photo } from '@/components/photo';
import { Text } from '@/components/text';
import { colors, edge, space } from '@/lib/theme';

/** The top of a course page: the photo of its field, with the course on a green plate. */
export function Cover({ name, field }: { name: string; field: string }) {
  const { width, height } = useWindowDimensions();
  const plate = Math.round(width * 0.86);
  const short = height < 700;
  return (
    <View style={[styles.cover, { minHeight: short ? 180 : 236, paddingTop: short ? 56 : 88 }]}>
      <Photo field={field} style={StyleSheet.absoluteFill} />
      <View style={[styles.plate, { maxWidth: plate }]}>
        <BigName name={name} size={short ? 44 : 52} width={plate - edge - space.xl} />
        <Text tone="white" style={styles.field}>
          {field}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cover: {
    marginTop: -space.l,
    marginHorizontal: -edge,
    alignItems: 'flex-start',
    justifyContent: 'flex-end',
  },
  plate: {
    paddingLeft: edge,
    paddingRight: space.xl,
    paddingVertical: space.m,
    backgroundColor: colors.green,
  },
  field: { marginTop: space.xs },
});
