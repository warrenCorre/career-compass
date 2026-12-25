import { StyleSheet, useWindowDimensions, View } from 'react-native';

// Sizes and places are shares of the screen's width and height.
const CIRCLES = [
  { size: 0.9, color: '#4A6A3B', opacity: 0.11, x: 0.37, y: -0.12 },
  { size: 0.75, color: '#A3C9A8', opacity: 0.16, x: -0.22, y: 0.76 },
  { size: 0.24, color: '#7FB069', opacity: 0.1, x: 0.86, y: 0.6 },
];

/** Soft circles behind a screen. */
export function Background() {
  const { width, height } = useWindowDimensions();
  return (
    <View style={styles.fill} aria-hidden>
      {CIRCLES.map(({ size, color, opacity, x, y }) => (
        <View
          key={color}
          style={{
            position: 'absolute',
            left: width * x,
            top: height * y,
            width: width * size,
            height: width * size,
            borderRadius: width,
            backgroundColor: color,
            opacity,
          }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { ...StyleSheet.absoluteFill, overflow: 'hidden', pointerEvents: 'none' },
});
