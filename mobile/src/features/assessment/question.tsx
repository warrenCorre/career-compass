import { useEffect, useRef } from 'react';
import { AccessibilityInfo, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import Animated, { FadeIn, FadeOut, LayoutAnimationConfig } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { Touch } from '@/components/touch';
import { AnswerDial } from '@/features/assessment/answer-dial';
import { questionSize, sizesFor, startsOf, tidyEnd } from '@/features/assessment/geometry';
import { usePhone } from '@/features/assessment/use-phone';
import { CHOICES } from '@/lib/assessment';
import { colors, edge, fonts } from '@/lib/theme';

/** How long the old question takes to make place for the new one. */
export const FADE = 120;

/** Between the green and the first answer. It belongs to that answer, so that nothing there is dead. */
const ABOVE = 10;

type Props = {
  text: string;
  chosen?: number;
  onAnswer: (value: number) => void;
  /** Offered when they carry on from last time. */
  onStartOver?: () => void;
};

/** The question changes. The dial and the answers stay where they are, under the thumb. */
export function QuestionView({ text, chosen, onAnswer, onStartOver }: Props) {
  const { bottom } = useSafeAreaInsets();
  const phone = usePhone();
  const sizes = sizesFor(phone);
  const question = tidyEnd(text);
  const scroller = useRef<ScrollViewInstance>(null);
  useEffect(() => {
    // With large letters the page can be scrolled down.
    scroller.current?.scrollTo({ y: 0, animated: false });
    AccessibilityInfo.announceForAccessibility(text);
  }, [text]);

  return (
    <ScrollView ref={scroller} contentContainerStyle={styles.page} overScrollMode="never" bounces={false}>
      <View style={styles.green}>
        <LayoutAnimationConfig skipEntering skipExiting>
          <Animated.View key={text} entering={FadeIn.duration(FADE)} exiting={FadeOut.duration(FADE)}>
            <Text kind="display" tone="white" textBreakStrategy="balanced" style={questionSize(question, phone)}>
              {question}
            </Text>
          </Animated.View>
        </LayoutAnimationConfig>
        <View style={styles.under}>
          <Text tone="white" style={styles.how}>
            How much is this like you?
          </Text>
          {onStartOver && <StartOver onPress={onStartOver} />}
        </View>
      </View>
      <View style={{ marginBottom: bottom + 6 }}>
        <View accessibilityRole="radiogroup" accessibilityLabel="How much is this like you?">
          {CHOICES.map(({ value, label }, i) => {
            const on = chosen === value;
            const starts = startsOf(i, sizes);
            return (
              <Touch
                key={value}
                accessibilityRole="radio"
                aria-checked={on}
                onPress={() => onAnswer(value)}
                style={[
                  styles.answer,
                  { minHeight: sizes.row, paddingLeft: starts.text },
                  i === 0 && { minHeight: sizes.row + ABOVE, paddingTop: ABOVE },
                  on && styles.on,
                ]}
              >
                <Text style={[styles.label, on && styles.labelOn]}>{label}</Text>
                {on && <Icon name="check" />}
                {i < CHOICES.length - 1 && <View style={[styles.line, { left: starts.line }]} />}
              </Touch>
            );
          })}
        </View>
        {sizes.radius > 0 && (
          <AnswerDial top={ABOVE} sizes={sizes} chosen={CHOICES.findIndex(({ value }) => value === chosen)} />
        )}
      </View>
    </ScrollView>
  );
}

/** `Link` is ink, for on white. */
function StartOver({ onPress }: { onPress: () => void }) {
  return (
    <Touch accessibilityRole="link" onPress={onPress} dark style={styles.over} outer={styles.overPlace}>
      <Text tone="white" style={styles.overText}>
        Start over
      </Text>
    </Touch>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1 },
  green: {
    flexGrow: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: edge,
    paddingTop: 12,
    paddingBottom: 26,
    backgroundColor: colors.green,
  },
  under: { flexDirection: 'row', alignItems: 'center', marginTop: 22 },
  how: { flex: 1 },
  over: { minHeight: 48, justifyContent: 'center', paddingLeft: edge },
  // As high as the line of text next to it, so that the question stays in its place.
  overPlace: { marginVertical: -13 },
  overText: { fontFamily: fonts.semi, textDecorationLine: 'underline' },
  answer: { flexDirection: 'row', alignItems: 'center', paddingRight: 22 },
  on: { backgroundColor: colors.tint },
  label: { flex: 1, fontFamily: fonts.semi, fontSize: 19, lineHeight: 24 },
  labelOn: { fontFamily: fonts.bold },
  line: { position: 'absolute', right: 0, bottom: 0, height: 1, backgroundColor: colors.line },
});
