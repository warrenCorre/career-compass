import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/button';
import { Text } from '@/components/text';
import { ProgressBar } from '@/features/assessment/progress';
import { colors, fonts, space } from '@/lib/theme';

type Props = PropsWithChildren<{
  /** Where they are, such as "7 of about 50". */
  title?: string;
  onBack: () => void;
  /** Closes the assessment, once it has started. */
  onLeave?: () => void;
  /** How far they are, from 0 to 1. */
  done?: number;
}>;

/** Every step of the assessment: a green bar that stays, and the step under it. */
export function Frame({ title, onBack, onLeave, done, children }: Props) {
  const { top } = useSafeAreaInsets();
  return (
    <View style={styles.frame}>
      <View style={[styles.header, { paddingTop: top }]}>
        <View style={styles.bar}>
          <IconButton icon="back" label="Go back" dark onPress={onBack} />
          <Text tone="white" numberOfLines={1} maxFontSizeMultiplier={1.4} style={styles.title}>
            {title}
          </Text>
          {onLeave && <IconButton icon="close" label="Leave the assessment" dark onPress={onLeave} />}
        </View>
        {done === undefined ? <View style={styles.line} /> : <ProgressBar done={done} />}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { flex: 1, backgroundColor: colors.white },
  header: { backgroundColor: colors.green },
  bar: { height: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.xs },
  title: { flex: 1, fontFamily: fonts.bold },
  line: { height: 4 },
});
