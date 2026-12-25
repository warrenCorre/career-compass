import { useEffect, useState, type PropsWithChildren, type ReactNode } from 'react';
import { AccessibilityInfo, ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/text';
import { AnswerDial } from '@/features/assessment/answer-dial';
import { questionSize, sizesFor } from '@/features/assessment/geometry';
import { usePhone } from '@/features/assessment/use-phone';
import { useLate } from '@/lib/late';
import { colors, edge, space } from '@/lib/theme';

type Props = PropsWithChildren<{
  /** As large as a question. */
  title: string;
  /** The white button. */
  action?: ReactNode;
}>;

/** A step without a question: all green, with its words low, where the questions are read. */
export function Page({ title, action, children }: Props) {
  const { bottom } = useSafeAreaInsets();
  const phone = usePhone();
  // The same dial as beside the answers, as large as the words leave room for.
  const { row, radius } = sizesFor({ ...phone, scale: 1 });
  const [room, setRoom] = useState(0);
  const r = Math.min(radius, Math.floor(room / 2 - space.l));
  useEffect(() => AccessibilityInfo.announceForAccessibility(title), [title]);
  return (
    <View style={[styles.green, { paddingBottom: bottom + space.l }]}>
      <ScrollView contentContainerStyle={styles.page} overScrollMode="never" bounces={false}>
        <View style={styles.room} onLayout={(e) => setRoom(e.nativeEvent.layout.height)}>
          {r >= 56 && <AnswerDial onGreen sizes={{ row: (row * r) / radius, radius: r }} top={(room - 5 * row * (r / radius)) / 2} />}
        </View>
        <Text kind="display" tone="white" textBreakStrategy="balanced" style={questionSize(title, phone)}>
          {title}
        </Text>
        {children && <View style={styles.words}>{children}</View>}
      </ScrollView>
      {action && <View style={styles.action}>{action}</View>}
    </View>
  );
}

/** While the server is busy. */
export function Waiting({ title, text }: { title: string; text?: string }) {
  const slow = useLate(4000);
  return (
    <Page title={title}>
      <Text tone="white" accessibilityLiveRegion="polite">
        {slow ? 'This is taking longer than usual. Still trying.' : text}
      </Text>
      <ActivityIndicator color={colors.white} size="large" style={styles.spinner} />
    </Page>
  );
}

/** While a screen opens. It is empty at first, so that a fast answer doesn't flash. */
export function Opening() {
  return useLate(300) ? <Waiting title="Getting your questions" /> : <View style={styles.green} />;
}

const styles = StyleSheet.create({
  green: { flex: 1, backgroundColor: colors.green },
  page: { flexGrow: 1, paddingHorizontal: edge },
  room: { flex: 1, marginLeft: -edge },
  words: { gap: space.m, marginTop: space.l },
  action: { paddingHorizontal: edge, paddingTop: space.xl },
  spinner: { alignSelf: 'flex-start', marginTop: space.m },
});
