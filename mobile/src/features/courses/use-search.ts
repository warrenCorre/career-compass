import { useFocusEffect } from 'expo-router';
import { useCallback, useDeferredValue, useState } from 'react';
import { BackHandler, Platform } from 'react-native';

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
