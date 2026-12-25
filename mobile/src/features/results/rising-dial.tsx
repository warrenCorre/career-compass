import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { Needle, POINTS } from '@/components/dial';
import type { Assessment, CourseMatch } from '@/lib/assessment';
import { colors } from '@/lib/theme';

const R = 34;
const LENGTH = R * 0.8;
/** Where the needle turns, from the side of the screen. */
const PIVOT = R * 0.23;

let risen: string | undefined;
const isNew = ({ id, created_at }: Assessment) =>
  id !== risen && Math.abs(Date.now() - Date.parse(created_at)) < 60_000;

/** The dial of the best match. When the result has just come in, its needle rises to its place once. */
export function RisingDial({ points, result }: { points: CourseMatch['level']; result: Assessment }) {
  const [rises] = useState(() => isNew(result));
  const angle = useSharedValue(rises ? 0 : POINTS[points]);
  useEffect(() => {
    risen = result.id;
    angle.set(withTiming(POINTS[points], { duration: 600, easing: Easing.out(Easing.cubic) }));
  }, [angle, points, result.id]);
  const turned = useAnimatedStyle(() => ({ transform: [{ rotate: `${-angle.get()}deg` }] }));
  return (
    <View aria-hidden>
      <Svg width={R} height={2 * R} viewBox={`0 ${-R} ${R} ${2 * R}`}>
        <Path d={`M0 ${-R}A${R} ${R} 0 0 1 0 ${R}Z`} fill={colors.green} />
      </Svg>
      <Animated.View style={[styles.needle, turned]}>
        <Svg width={2 * LENGTH} height={2 * LENGTH} viewBox={`${-LENGTH} ${-LENGTH} ${2 * LENGTH} ${2 * LENGTH}`}>
          <Needle length={LENGTH} thick={R * 0.14} />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  needle: { position: 'absolute', left: PIVOT - LENGTH, top: R - LENGTH },
});
