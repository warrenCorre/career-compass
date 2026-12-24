import * as SecureStore from 'expo-secure-store';

type Key = 'refresh_token' | 'assessment';

async function load(key: Key): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    // Android can lose the key that unlocks this, for example after moving to a new phone.
    return null;
  }
}

async function save(key: Key, value: string | null): Promise<void> {
  if (value) await SecureStore.setItemAsync(key, value);
  else await SecureStore.deleteItemAsync(key);
}

export const loadToken = () => load('refresh_token');
export const saveToken = (token: string | null) => save('refresh_token', token);

/** An unfinished assessment. */
export const loadProgress = () => load('assessment');
export const saveProgress = (progress: string | null) => save('assessment', progress);
