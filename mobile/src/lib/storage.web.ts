// Students only use the phone app. This is for previewing screens in a browser.
const KEY = 'refresh_token';

export async function loadToken(): Promise<string | null> {
  return sessionStorage.getItem(KEY);
}

export async function saveToken(token: string | null): Promise<void> {
  if (token) sessionStorage.setItem(KEY, token);
  else sessionStorage.removeItem(KEY);
}
