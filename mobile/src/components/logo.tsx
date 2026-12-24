import Svg, { Circle, Path } from 'react-native-svg';

/** The CareerCompass cap: a graduation cap with a compass needle. */
export function Logo({ size, color, needle }: { size: number; color: string; needle: string }) {
  return (
    <Svg width={size} height={(size * 155) / 198} viewBox="0 0 198 155">
      <Path d="M99 0 198 56 99 112 0 56Z" fill={color} />
      <Path d="M61 96 98.500 117.500 143 92V132Q96 174 61 140Z" fill={color} />
      <Path d="M69 32H73L95.500 43.500 103 52 94 60 88 56.500Z" fill={needle} />
      <Circle cx={99} cy={56} r={7} fill={needle} />
    </Svg>
  );
}
