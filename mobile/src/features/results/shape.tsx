import { StyleSheet, View } from 'react-native';

import { Bar, Shapes } from '@/components/shapes';
import { beside, colors, edge, space } from '@/lib/theme';

/** Keeps the green header as high as it will be, with the date and the two views in it. */
export const TopShape = () => <View style={styles.top} />;

function DialShape({ radius: r }: { radius: number }) {
  const round = { width: r, height: 2 * r, borderTopRightRadius: r, borderBottomRightRadius: r };
  return <View style={[styles.dial, round]} />;
}

/** In place of a `MatchRow`. */
export function MatchShape() {
  return (
    <View style={styles.row}>
      <DialShape radius={26} />
      <View style={styles.lines}>
        <Bar width="55%" height={16} />
        <Bar width="70%" />
      </View>
    </View>
  );
}

export function ResultsShape() {
  return (
    <Shapes style={styles.all}>
      <View style={styles.photo} />
      <View style={styles.best}>
        <DialShape radius={34} />
        <View style={styles.lines}>
          <Bar width="60%" height={32} />
          <Bar width="45%" />
          <Bar style={styles.reason} />
          <Bar width="70%" />
        </View>
      </View>
      {[2, 3, 4, 5].map((rank) => (
        <MatchShape key={rank} />
      ))}
    </Shapes>
  );
}

const styles = StyleSheet.create({
  top: { height: 80 },
  all: { gap: 0 },
  photo: { height: 96, marginTop: -space.l, marginHorizontal: -edge, backgroundColor: colors.shape },
  dial: { position: 'absolute', left: -edge, backgroundColor: colors.shape },
  best: { minHeight: 68, marginTop: space.m, marginBottom: space.l },
  row: { height: 72, justifyContent: 'center' },
  lines: { gap: space.s, marginLeft: beside - edge },
  reason: { marginTop: space.s },
});
