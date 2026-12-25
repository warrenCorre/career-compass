import { useEffect, useRef, type ReactNode } from 'react';
import { AccessibilityInfo, ScrollView, StyleSheet, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';
import Animated, { FadeInLeft, FadeInRight } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { Bar, Shapes } from '@/components/shapes';
import { Text } from '@/components/text';
import { Touch } from '@/components/touch';
import { CHOICES } from '@/lib/assessment';
import { colors, radius, space } from '@/lib/theme';

/** Which way the student went to get here, or nothing when the screen opened on it. */
export type Way = 'forward' | 'back' | undefined;

/** From this height there is room for a larger question and larger answers. */
const TALL = 740;

const entering = { forward: FadeInRight.duration(180), back: FadeInLeft.duration(180) };

type Props = {
  text: string;
  chosen?: number;
  way: Way;
  onAnswer: (value: number) => void;
  /** Above the question. */
  children?: ReactNode;
};

/** The question changes and the answers stay where they are, under the thumb. */
export function QuestionView({ text, chosen, way, onAnswer, children }: Props) {
  const { bottom } = useSafeAreaInsets();
  const tall = useWindowDimensions().height >= TALL;
  const scroller = useRef<ScrollViewInstance>(null);
  useEffect(() => {
    // With large letters the page can be scrolled down.
    scroller.current?.scrollTo({ y: 0, animated: false });
    AccessibilityInfo.announceForAccessibility(text);
  }, [text]);

  return (
    <ScrollView ref={scroller} contentContainerStyle={[styles.content, { paddingBottom: bottom + space.l }]}>
      {children}
      <View style={styles.question}>
        <Text kind="small" tone="muted">
          How much is this like you?
        </Text>
        <Animated.View key={text} entering={way && entering[way]} style={styles.statement}>
          <Text kind={tall ? 'display' : 'title'}>{text}</Text>
        </Animated.View>
      </View>
      <View accessibilityRole="radiogroup" style={styles.answers}>
        {CHOICES.map(({ value, label }) => {
          const on = chosen === value;
          return (
            <Touch
              key={value}
              accessibilityRole="radio"
              aria-checked={on}
              onPress={() => onAnswer(value)}
              corners={radius.s}
              style={[styles.answer, tall && styles.tall, on && styles.on]}
            >
              <Text kind="strong" style={styles.label}>
                {label}
              </Text>
              {on && <Icon name="check" size={22} color={colors.green} />}
            </Touch>
          );
        })}
      </View>
    </ScrollView>
  );
}

export function QuestionShapes() {
  const { bottom } = useSafeAreaInsets();
  const tall = useWindowDimensions().height >= TALL;
  return (
    <View style={[styles.content, styles.shapes, { paddingBottom: bottom + space.l }]}>
      <Shapes style={styles.answers}>
        <Bar height={tall ? 440 : 230} round={radius.m} style={styles.card} />
        {CHOICES.map(({ value }) => (
          <Bar key={value} height={tall ? 60 : 52} round={radius.s} />
        ))}
      </Shapes>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, gap: space.l, paddingHorizontal: space.l },
  question: {
    flexGrow: 1,
    gap: space.s,
    padding: space.l,
    borderRadius: radius.m,
    backgroundColor: colors.greenSoft,
  },
  statement: { flexGrow: 1, justifyContent: 'center' },
  answers: { gap: space.s },
  answer: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    paddingHorizontal: space.l,
    paddingVertical: space.m,
    borderRadius: radius.s,
    borderWidth: 1.5,
    borderColor: colors.outline,
    backgroundColor: colors.white,
  },
  tall: { minHeight: 60 },
  on: { borderColor: colors.green, backgroundColor: colors.greenSoft },
  label: { flex: 1 },
  shapes: { justifyContent: 'flex-end' },
  card: { marginBottom: space.s },
});
