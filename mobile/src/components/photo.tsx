import { Image } from 'expo-image';
import { StyleSheet, View, type ImageStyle, type StyleProp } from 'react-native';

import { Text } from '@/components/text';
import { photoOf } from '@/lib/photos';
import { colors, edge, space } from '@/lib/theme';

/** The photo of a field. It is decoration, so screen readers skip it. Once per field on a screen. */
export function Photo({ field, style }: { field: string; style?: StyleProp<ImageStyle> }) {
  return (
    <Image source={photoOf(field)} contentFit="cover" accessible={false} style={[styles.photo, style]} />
  );
}

/** A field as a strip of its photo from side to side, with its name on a green plate. */
export function FieldBand({ field, height = 96 }: { field: string; height?: number }) {
  return (
    <View style={[styles.band, { minHeight: height }]}>
      <Photo field={field} style={StyleSheet.absoluteFill} />
      <View style={styles.plate}>
        <Text kind="heading" tone="white">
          {field}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  photo: { backgroundColor: colors.shape },
  band: { marginHorizontal: -edge, paddingTop: space.xl, alignItems: 'flex-start', justifyContent: 'flex-end' },
  plate: {
    maxWidth: '85%',
    paddingLeft: edge,
    paddingRight: space.l,
    paddingVertical: space.s,
    backgroundColor: colors.green,
  },
});
