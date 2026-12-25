import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { Touch } from '@/components/touch';
import { colors, space } from '@/lib/theme';

/** The student's initial, at the end of the green bar. */
export function ProfileButton({ name }: { name?: string }) {
  return (
    <Touch
      accessibilityLabel="Profile"
      onPress={() => router.navigate('/account')}
      corners={24}
      dark
      style={styles.touch}
      outer={styles.place}
    >
      <View style={styles.circle}>
        {name ? (
          <Text kind="strong" maxFontSizeMultiplier={1.2}>
            {[...name][0].toUpperCase()}
          </Text>
        ) : (
          <Icon name="person" size={22} />
        )}
      </View>
    </Touch>
  );
}

const styles = StyleSheet.create({
  touch: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  // The circle, and not the space around it, ends at the side margin.
  place: { marginRight: space.m - 2 },
  circle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
  },
});
