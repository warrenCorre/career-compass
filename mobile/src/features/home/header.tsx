import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Logo } from '@/components/logo';
import { Text } from '@/components/text';
import { colors, space } from '@/lib/theme';

/** The green top of Home. The name joins the greeting once it is known. */
export function Header({ name }: { name?: string }) {
  const { top } = useSafeAreaInsets();
  return (
    <View style={[styles.header, { paddingTop: top + space.l }]}>
      <Logo size={40} color={colors.white} needle={colors.green} />
      <Text kind="title" tone="white" numberOfLines={2} style={styles.greeting}>
        {name ? `Hi, ${name}` : 'Hi'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    paddingHorizontal: space.l,
    paddingBottom: space.l,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    backgroundColor: colors.green,
  },
  greeting: { flex: 1 },
});
