import { useFocusEffect } from 'expo-router';
import { useCallback, useDeferredValue, useState } from 'react';
import { BackHandler, Platform, StyleSheet, View } from 'react-native';

import { IconButton } from '@/components/button';
import { Field } from '@/components/input';
import { colors } from '@/lib/theme';

/** What is typed in the search field. The list follows a moment later, so that typing stays quick. */
export function useSearch() {
  const [text, setText] = useState('');
  const typed = useDeferredValue(text).trim();
  // One letter fits half of all courses.
  const searching = typed.length > 1;

  useFocusEffect(
    useCallback(() => {
      if (!searching || Platform.OS !== 'android') return;
      const back = BackHandler.addEventListener('hardwareBackPress', () => {
        setText('');
        return true;
      });
      return () => back.remove();
    }, [searching]),
  );
  return { text, setText, typed, searching };
}

export function SearchBar({ text, onText }: { text: string; onText: (text: string) => void }) {
  return (
    <View>
      <Field
        label="Search courses"
        hideLabel
        placeholder="Course, code or field"
        icon="search"
        value={text}
        onChangeText={onText}
        maxLength={80}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        style={styles.input}
      />
      {!!text && (
        <View style={styles.clear}>
          <IconButton
            icon="close"
            label="Clear the search"
            color={colors.muted}
            onPress={() => onText('')}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  input: { paddingRight: 40 },
  clear: { position: 'absolute', right: 2, top: 2 },
});
