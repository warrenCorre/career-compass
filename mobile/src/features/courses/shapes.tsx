import { StyleSheet, View } from 'react-native';

import { Bar, Shapes } from '@/components/shapes';
import { colors, radius, space } from '@/lib/theme';

/** Stands in for a group of courses. */
export function RowShapes({ rows = 5, photos = true }: { rows?: number; photos?: boolean }) {
  return (
    <Shapes style={styles.group}>
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} style={styles.row}>
          {photos && <Bar width={48} height={48} round={radius.s} />}
          <View style={styles.text}>
            <Bar width="35%" height={12} />
            <Bar width={i % 2 ? '60%' : '80%'} height={16} />
            <Bar width="45%" height={12} />
          </View>
        </View>
      ))}
    </Shapes>
  );
}

const styles = StyleSheet.create({
  group: { gap: 0, borderRadius: radius.m, backgroundColor: colors.white },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m, padding: space.l },
  text: { flex: 1, gap: space.s },
});
