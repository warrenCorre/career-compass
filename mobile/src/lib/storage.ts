import * as SecureStore from 'expo-secure-store';

const KEY = 'refresh_token';

export async function loadToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(KEY);
  } catch {
    // Android can lose the key that unlocks this, for example after moving to a new phone.
    return null;
  }
}

export async function saveToken(token: string | null): Promise<void> {
  if (token) await SecureStore.setItemAsync(KEY, token);
  else await SecureStore.deleteItemAsync(KEY);
}
