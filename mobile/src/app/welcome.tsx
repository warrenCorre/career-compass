import { router } from 'expo-router';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, G, Path } from 'react-native-svg';

import { Button } from '@/components/button';
import { Needle } from '@/components/dial';
import { Logo } from '@/components/logo';
import { Text } from '@/components/text';
import { colors, edge, fonts, space } from '@/lib/theme';

/** Real courses around the compass, each at its angle. The needle points at none of them. */
const COURSES = [
  { name: 'Nursing', angle: 66 },
  { name: 'Accountancy', angle: -2 },
  { name: 'Computer Science', angle: -32 },
  { name: 'Civil Engineering', angle: -64 },
];
const NEEDLE = 30;

/** What the buttons and the sentence need under the compass. */
const BELOW = 340;

export default function Welcome() {
  const { top, bottom } = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const radius = Math.max(112, Math.min(width * 0.52, (height - top - bottom - BELOW - 56) / 2));
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={[styles.green, { paddingTop: top }]}>
        <View style={styles.name}>
          <Logo size={38} color={colors.white} needle={colors.green} />
          <Text kind="heading" tone="white" style={styles.grow}>
            CareerCompass
          </Text>
        </View>
        <View style={styles.middle}>
          <Compass radius={radius} />
        </View>
      </View>
      <View style={[styles.below, { paddingBottom: bottom + space.s }]}>
        <Text style={styles.sentence}>
          Answer about 50 questions and see which college courses match you.
        </Text>
        <Button title="Create account" onPress={() => router.navigate('/signup')} />
        <Button title="Log in" kind="outline" onPress={() => router.navigate('/login')} />
        <Button title="Browse courses" kind="link" onPress={() => router.navigate('/explore')} />
      </View>
    </ScrollView>
  );
}

/** A picture of what the app does, so screen readers skip it. The sentence under it says the same. */
function Compass({ radius: r }: { radius: number }) {
  const at = (angle: number, from: number) => {
    const turn = (angle * Math.PI) / 180;
    return { x: Math.cos(turn) * from, y: r - Math.sin(turn) * from };
  };
  const place = (angle: number) => {
    const { x, y } = at(angle, r);
    // A box around the point, so that text of any size is centred on it.
    return [styles.label, { left: x + space.l, top: y - 50 }];
  };
  return (
    <View style={{ height: 2 * r }} aria-hidden>
      <Svg width={r} height={2 * r} viewBox={`0 0 ${r} ${2 * r}`}>
        <Path d={`M0 0A${r} ${r} 0 0 1 0 ${2 * r}Z`} fill={colors.deep} />
        {COURSES.map(({ angle }) => {
          const { x, y } = at(angle, r - 14);
          return <Circle key={angle} cx={x} cy={y} r={4} fill={colors.white} />;
        })}
        <G transform={`translate(0 ${r}) rotate(${-NEEDLE})`}>
          <Needle length={r * 0.9} thick={r * 0.09} />
        </G>
      </Svg>
      {COURSES.map(({ name, angle }) => (
        <View key={name} style={place(angle)}>
          <Text tone="white" maxFontSizeMultiplier={1.2} style={styles.course}>
            {name}
          </Text>
        </View>
      ))}
      <View style={place(NEEDLE)}>
        <Text kind="title" tone="white" maxFontSizeMultiplier={1.2} style={r > 150 && styles.large}>
          {'The one that\nfits you'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  content: { flexGrow: 1 },
  green: { flexGrow: 1, backgroundColor: colors.green },
  name: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: space.m, paddingHorizontal: edge },
  grow: { flex: 1 },
  middle: { flexGrow: 1, justifyContent: 'center', paddingVertical: space.l },
  label: { position: 'absolute', right: edge, height: 100, justifyContent: 'center' },
  course: { fontFamily: fonts.semi, fontSize: 17 },
  large: { fontSize: 28, lineHeight: 32 },
  below: { gap: space.s, paddingHorizontal: edge, paddingTop: space.xl },
  sentence: { marginBottom: space.m, fontSize: 17, lineHeight: 25 },
});
