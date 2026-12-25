import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

/**
 * Keeps answers from the server on the phone, so that screens open at once and still work without
 * signal. Everything is cleared when a student logs in or out.
 */

type Kept<T> = { data: T; at: number };

const FOLDER = 'kept:';
// Another version of the app may expect other data.
const PREFIX = `${FOLDER}${Constants.expoConfig?.version}:`;

const kept = new Map<string, Kept<unknown>>();
const running = new Map<string, Promise<unknown>>();
const listeners = new Set<() => void>();
let account = 0;

// One after another, so that clearing can't remove something that was kept after it.
let disk: Promise<unknown> = Promise.resolve();
const onDisk = (work: () => Promise<unknown>) => {
  // Without storage everything still works, only not without signal.
  disk = disk.then(work).catch(() => {});
  return disk;
};

const changed = () => listeners.forEach((listener) => listener());

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const peek = <T>(key: string) => kept.get(key) as Kept<T> | undefined;

export function put<T>(key: string, data: T) {
  const entry = { data, at: Date.now() };
  kept.set(key, entry);
  changed();
  onDisk(() => AsyncStorage.setItem(PREFIX + key, JSON.stringify(entry)));
}

export function drop(key: string) {
  kept.delete(key);
  changed();
  onDisk(() => AsyncStorage.removeItem(PREFIX + key));
}

/** Get something from the server and keep it. Screens that ask at the same time share one request. */
export function load<T>(key: string, get: () => Promise<T>): Promise<T> {
  const same = running.get(key);
  if (same) return same as Promise<T>;
  const asked = account;
  const work = get()
    .then((data) => {
      if (asked !== account) throw new Error('Please try again.');
      put(key, data);
      return data;
    })
    .finally(() => {
      if (running.get(key) === work) running.delete(key);
    });
  running.set(key, work);
  return work;
}

/** Read back what was kept when the app was last open. */
export async function restore() {
  await onDisk(async () => {
    const keys = (await AsyncStorage.getAllKeys()).filter((key) => key.startsWith(FOLDER));
    const old = keys.filter((key) => !key.startsWith(PREFIX));
    if (old.length) await AsyncStorage.multiRemove(old);
    for (const [key, value] of await AsyncStorage.multiGet(keys.filter((k) => !old.includes(k)))) {
      if (value) kept.set(key.slice(PREFIX.length), JSON.parse(value));
    }
  });
  changed();
}

export function clear() {
  account += 1;
  kept.clear();
  running.clear();
  changed();
  return onDisk(async () => {
    const keys = (await AsyncStorage.getAllKeys()).filter((key) => key.startsWith(FOLDER));
    if (keys.length) await AsyncStorage.multiRemove(keys);
  });
}
