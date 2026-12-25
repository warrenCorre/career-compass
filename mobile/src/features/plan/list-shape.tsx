import { StyleSheet, View } from 'react-native';

import { Bar } from '@/components/shapes';
import { colors, radius, space } from '@/lib/theme';

/** Stands in for a white block with rows of text, inside `Shapes`. */
export function ListShape({ rows, lines }: { rows: number; lines: number }) {
  return (
    <View style={styles.block}>
      {Array.from({ length: rows }, (_, row) => (
        <View key={row} style={styles.row}>
          <Bar width="70%" height={16} />
          {Array.from({ length: lines }, (_, line) => (
            <Bar key={line} width={line === lines - 1 ? '45%' : '95%'} height={12} />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { padding: space.l, gap: space.xl, borderRadius: radius.m, backgroundColor: colors.white },
  row: { gap: space.s },
});
