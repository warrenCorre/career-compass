import type { ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

type Props = Omit<PressableProps, 'style' | 'children'> & {
  children: ReactNode;
  /** The corners that the ripple has to stay inside. */
  corners?: number;
  /** For something on a green surface. */
  dark?: boolean;
  style?: StyleProp<ViewStyle>;
  /** How it sits among its neighbours: flex, width and margins. */
  outer?: StyleProp<ViewStyle>;
};

/** Anything that can be tapped. It answers with a ripple on Android, and by fading elsewhere. */
export function Touch({ corners = 0, dark, style, outer, children, ...props }: Props) {
  return (
    <View style={[styles.clip, !!corners && { borderRadius: corners }, outer]}>
      <Pressable
        accessibilityRole="button"
        android_ripple={{
          color: dark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(26, 32, 22, 0.1)',
          foreground: true,
        }}
        {...props}
        style={({ pressed }) => [style, pressed && Platform.OS !== 'android' && styles.pressed]}
      >
        {children}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  pressed: { opacity: 0.7 },
});
