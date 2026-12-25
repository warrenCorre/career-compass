import { Image } from 'expo-image';
import { StyleSheet, View, type ImageStyle, type StyleProp } from 'react-native';

import { Text } from '@/components/text';
import { Touch } from '@/components/touch';
import type { Category } from '@/lib/api';
import { openField } from '@/lib/links';
import { photoOf } from '@/lib/photos';
import { colors, radius, space } from '@/lib/theme';

/** The photo of a field. It is decoration, so screen readers skip it. */
export function Photo({ field, style }: { field: string; style?: StyleProp<ImageStyle> }) {
  return (
    <Image source={photoOf(field)} contentFit="cover" accessible={false} style={[styles.photo, style]} />
  );
}

/** A field as a photo with its name below, for a grid or a strip that scrolls sideways. */
export function FieldTile({ field, width }: { field: Category; width: number | `${number}%` }) {
  return (
    <Touch
      accessibilityLabel={`${field.name}, ${field.courses.length} courses`}
      onPress={() => openField(field.id)}
      corners={radius.m}
      outer={[styles.tile, { width }]}
      style={styles.fill}
    >
      <Photo field={field.name} style={styles.tilePhoto} />
      <View style={styles.caption}>
        <Text kind="strong">{field.name}</Text>
        <Text kind="small" tone="muted">
          {field.courses.length} courses
        </Text>
      </View>
    </Touch>
  );
}

const styles = StyleSheet.create({
  photo: { backgroundColor: colors.shape },
  tile: { backgroundColor: colors.white },
  fill: { flexGrow: 1 },
  tilePhoto: { width: '100%', height: 104 },
  caption: { gap: 2, padding: space.m },
});
