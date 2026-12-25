import { useHeaderHeight } from 'expo-router/react-navigation';
import type { PropsWithChildren } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Background } from '@/components/background';

/** A screen with fields, which stay clear of the keyboard. */
export function FormScreen({ children }: PropsWithChildren) {
  const headerHeight = useHeaderHeight();
  const { top, bottom } = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      behavior="padding"
      keyboardVerticalOffset={headerHeight}
      style={styles.fill}
    >
      <Background />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: headerHeight ? 8 : top + 24, paddingBottom: bottom + 24 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { paddingHorizontal: 24, gap: 18 },
});
