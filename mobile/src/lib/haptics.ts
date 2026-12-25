import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/** A light tick under the finger. Phones where touch feedback is off stay still. */
export function tick() {
  const done =
    Platform.OS === 'android'
      ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Segment_Tick)
      : Haptics.selectionAsync();
  // It is only a nice extra, so a phone that can't do it carries on.
  done.catch(() => {});
}
