// Students only use the phone app. This is for previewing screens in a browser.
type Key = 'refresh_token' | `assessment.${string}`;

const load = async (key: Key) => sessionStorage.getItem(key);

async function save(key: Key, value: string | null) {
  if (value) sessionStorage.setItem(key, value);
  else sessionStorage.removeItem(key);
}

export const loadToken = () => load('refresh_token');
export const saveToken = (token: string | null) => save('refresh_token', token);
export const loadProgress = (user: string) => load(`assessment.${user}`);
export const saveProgress = (user: string, progress: string | null) =>
  save(`assessment.${user}`, progress);
