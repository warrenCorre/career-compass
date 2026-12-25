import { StyleSheet, View } from 'react-native';

import { Bar, Shapes } from '@/components/shapes';
import { colors, radius, space } from '@/lib/theme';

export function ResultsShape() {
  return (
    <Shapes style={styles.gap}>
      <View style={styles.lines}>
        <Bar width="80%" height={18} />
        <Bar width="40%" />
      </View>
      <Bar height={52} round={radius.full} />
      <View style={styles.section}>
        <Bar width="45%" height={20} />
        <View style={styles.card}>
          <Bar height={128} round={0} />
          <View style={styles.text}>
            <Bar width="30%" height={24} />
            <Bar width="85%" height={24} />
            <Bar />
            <Bar width="70%" />
          </View>
        </View>
      </View>
    </Shapes>
  );
}

const styles = StyleSheet.create({
  gap: { gap: space.xl },
  lines: { gap: space.s },
  section: { gap: space.m },
  card: { borderRadius: radius.m, overflow: 'hidden', backgroundColor: colors.white },
  text: { gap: space.m, padding: space.l },
});
