import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { Icon } from '@/components/icon';
import { BigName } from '@/components/match';
import { Photo } from '@/components/photo';
import { Touch } from '@/components/touch';
import { DialWords } from '@/features/home/dial-words';
import { LEVELS, type Assessment } from '@/lib/assessment';
import { openCourse } from '@/lib/links';
import { colors, edge, space } from '@/lib/theme';

const ARROW = 24;

/** The best match, as the green header of Home. All of it opens the course. */
export function Answer({ result, name }: { result: Assessment; name?: string }) {
  const { width, height } = useWindowDimensions();
  const short = height < 700;
  const [best] = result.matches;
  const reason = best.reasons.find(({ kind }) => kind !== 'watch')?.text;
  // The order says little when the answers fit a few courses equally well.
  const is = result.close_call ? 'one of your best matches is' : 'your best match is';
  const before = name ? `${name}, ${is}` : is[0].toUpperCase() + is.slice(1);
  return (
    <Touch
      accessibilityLabel={[`${before} ${best.name}`, LEVELS[best.level], reason].filter(Boolean).join('. ')}
      onPress={() => openCourse(best.code)}
      dark
      outer={styles.answer}
    >
      <View aria-hidden style={styles.words}>
        <View style={styles.name}>
          <View style={styles.grow}>
            <BigName
              name={best.name}
              size={short ? 52 : 64}
              width={width - 2 * edge - ARROW - space.m}
              before={before}
            />
          </View>
          <View style={styles.arrow}>
            <Icon name="arrow" size={ARROW} color={colors.white} />
          </View>
        </View>
        <DialWords points={best.level} title={LEVELS[best.level]} text={reason} />
      </View>
      <Photo field={best.field} style={{ height: short ? 84 : 118 }} />
    </Touch>
  );
}

const styles = StyleSheet.create({
  // To the sides and the end of the green header.
  answer: { marginHorizontal: -edge, marginBottom: -space.l },
  words: { gap: space.m, paddingHorizontal: edge, paddingTop: space.s, paddingBottom: space.l },
  name: { flexDirection: 'row', gap: space.m },
  grow: { flex: 1 },
  // Beside the name itself, below the two small lines above it.
  arrow: { justifyContent: 'center', paddingTop: 46 },
});
