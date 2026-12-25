import Svg, { Circle, G, Path } from 'react-native-svg';

import { colors } from '@/lib/theme';

/** Where the needle points: up is like the student, down is not. In degrees above level. */
export const POINTS = { strong: 70, good: 30, possible: 0, watch: -30 };

/** The needle from the cap in the logo, pointing right from its middle. */
export function Needle({ length, thick, color = colors.marigold }: { length: number; thick: number; color?: string }) {
  const tip = length - thick * 0.22;
  const side = thick * 0.22;
  return (
    <>
      <Path d={`M0 ${-thick} L${tip} ${-side} Q${length} 0 ${tip} ${side} L0 ${thick}Z`} fill={color} />
      <Circle r={thick * 1.25} fill={color} />
    </>
  );
}

type DialProps = {
  points: keyof typeof POINTS;
  /** Half its height, which is also its width. */
  radius?: number;
  /** On a green surface. */
  onGreen?: boolean;
};

/**
 * Half a compass at the left side of the screen. The words next to it say the same, so screen readers
 * skip it.
 */
export function Dial({ points, radius: r = 26, onGreen }: DialProps) {
  const angle = POINTS[points];
  return (
    <Svg width={r} height={2 * r} viewBox={`0 ${-r} ${r} ${2 * r}`} aria-hidden>
      <Path d={`M0 ${-r}A${r} ${r} 0 0 1 0 ${r}Z`} fill={onGreen ? colors.deep : colors.green} />
      <G transform={`translate(${r * 0.23} 0) rotate(${-angle})`}>
        <Needle length={r * (angle > 50 ? 0.8 : 0.7)} thick={r * (r < 30 ? 0.17 : 0.14)} />
      </G>
    </Svg>
  );
}
