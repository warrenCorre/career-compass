import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

const { Clock_Tick, Confirm } = Haptics.AndroidHaptics;

function play(android: Haptics.AndroidHaptics, ios: () => Promise<void>) {
  // It is only a nice extra, so a phone that can't do it, or has it turned off, stays still.
  (Platform.OS === 'android' ? Haptics.performAndroidHapticsAsync(android) : ios()).catch(() => {});
}

/** A light tick under the finger, for a choice. */
export const tick = () => play(Clock_Tick, Haptics.selectionAsync);

/** For the one moment that matters: the results are in. */
export const arrived = () => play(Confirm, Haptics.notificationAsync);
