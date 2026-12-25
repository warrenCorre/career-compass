import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { Needle } from '@/components/dial';
import { angleOf, type Sizes } from '@/features/assessment/geometry';
import { TURN } from '@/features/assessment/progress';
import { CHOICES } from '@/lib/assessment';
import { colors } from '@/lib/theme';

type Props = { sizes: Sizes; chosen?: number; top?: number; onGreen?: boolean };

/**
 * Half a compass at the side of the screen, next to the answers. The needle turns to the one that is
 * chosen, or lies level when none is (-1). Taps go through it, to the answer behind it.
 */
export function AnswerDial({ sizes, chosen = -1, top = 0, onGreen }: Props) {
  const { radius: r, row } = sizes;
  const angle = chosen < 0 ? 0 : angleOf(chosen, sizes);
  const shown = useSharedValue(angle);
  useEffect(() => {
    // With "Remove animations" on, Reanimated jumps to the end by itself.
    shown.set(withTiming(angle, TURN));
  }, [shown, angle]);
  const turned = useAnimatedStyle(() => ({ transform: [{ rotate: `${-shown.get()}deg` }] }));

  return (
    <View aria-hidden style={[styles.dial, { top: top + 2.5 * row - r, width: r, height: 2 * r }]}>
      <Svg width={r} height={2 * r} viewBox={`0 ${-r} ${r} ${2 * r}`}>
        <Path d={`M0 ${-r}A${r} ${r} 0 0 1 0 ${r}Z`} fill={onGreen ? colors.deep : colors.green} />
        {CHOICES.map(({ value }, i) => {
          const at = (angleOf(i, sizes) * Math.PI) / 180;
          return <Circle key={value} cx={Math.cos(at) * (r - 14)} cy={-Math.sin(at) * (r - 14)} r={4} fill={colors.white} />;
        })}
      </Svg>
      {/* As wide as the whole compass, so that it turns around its own middle. */}
      <Animated.View style={[styles.needle, { left: -r }, turned]}>
        <Svg width={2 * r} height={2 * r} viewBox={`${-r} ${-r} ${2 * r} ${2 * r}`}>
          <Needle length={r - 26} thick={Math.min(15, r * 0.125)} />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  dial: { position: 'absolute', left: 0, overflow: 'hidden', pointerEvents: 'none' },
  needle: { position: 'absolute', top: 0 },
});
