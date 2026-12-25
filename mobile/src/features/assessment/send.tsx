import { useEffect } from 'react';
import { AccessibilityInfo, ActivityIndicator, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { ApiError } from '@/lib/api';
import { colors, space } from '@/lib/theme';

/** After the last answer: on its way, not sent yet, or not arrived. */
export function SendView({ busy, error }: { busy: boolean; error?: Error }) {
  const title = busy ? 'Finding your courses' : error ? "Couldn't send your answers" : 'You answered everything';
  const offline = error instanceof ApiError && error.status === 0;
  useEffect(() => AccessibilityInfo.announceForAccessibility(title), [title]);
  return (
    <View style={styles.view}>
      <View style={styles.sign}>
        {busy ? (
          <ActivityIndicator color={colors.green} size="large" />
        ) : (
          <Icon
            name={offline ? 'offline' : error ? 'info' : 'check'}
            size={40}
            color={error ? colors.gold : colors.green}
          />
        )}
      </View>
      <Text kind="title">{title}</Text>
      {error && <Text accessibilityRole="alert">{error.message}</Text>}
      <Text tone="muted">
        {busy
          ? 'We compare your answers with every course in your two fields.'
          : error
            ? 'All your answers are safe on this phone.'
            : 'Send your answers to see which courses fit you.'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  view: { flex: 1, justifyContent: 'center', gap: space.s },
  sign: { minHeight: 48, alignItems: 'flex-start', justifyContent: 'center' },
});
