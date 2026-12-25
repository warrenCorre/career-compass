import { StyleSheet, View } from 'react-native';

import { Dial, type POINTS } from '@/components/dial';
import { Text } from '@/components/text';
import { beside, edge, space } from '@/lib/theme';

type Props = { points: keyof typeof POINTS; title: string; text?: string };

/** The compass at the side of the green header, with what it says in words. */
export function DialWords({ points, title, text }: Props) {
  return (
    <View style={styles.row}>
      <View style={styles.dial}>
        <Dial points={points} radius={38} onGreen />
      </View>
      <View style={styles.words}>
        <Text kind="strong" tone="white">
          {title}
        </Text>
        {text && <Text tone="white">{text}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  dial: { width: beside, marginLeft: -edge },
  words: { flex: 1, gap: space.xs / 2 },
});
