import Constants from 'expo-constants';

import type { components } from './api-types';
import { loadToken, saveToken } from './storage';

type Schemas = components['schemas'];
export type User = Schemas['UserOut'];
export type Category = Schemas['CategoryOut'];
export type CourseDetail = Schemas['CourseDetailOut'];

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    /** Problems with single fields, by the name the API uses. */
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

function baseUrl(): string {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL;
  // In development the API runs on the same PC that serves this app to the phone.
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  return `http://${host || 'localhost'}:8000`;
}

type Options = { method?: string; body?: unknown; token?: string };

async function send<T>(path: string, { method = 'GET', body, token }: Options = {}): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);
  let status: number;
  let text: string;
  try {
    const response = await fetch(`${baseUrl()}/api${path}`, {
      method,
      headers: {
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
    status = response.status;
    text = await response.text();
  } catch {
    throw new ApiError(0, "Can't reach CareerCompass. Check your connection and try again.");
  } finally {
    clearTimeout(timer);
  }

  let data: any;
  try {
    data = text ? JSON.parse(text) : undefined;
  } catch {
    data = undefined;
  }
  if (status >= 200 && status < 300) return data as T;
  if (Array.isArray(data?.detail)) {
    const fields = Object.fromEntries(
      data.detail.map((e: { loc: string[]; msg: string }) => [
        e.loc[e.loc.length - 1],
        e.msg.replace(/^Value error, /, ''),
      ]),
    );
    throw new ApiError(status, 'Please check the highlighted details.', fields);
  }
  const message = typeof data?.detail === 'string' ? data.detail : 'Something went wrong. Try again.';
  throw new ApiError(status, message);
}

// The login. It lives outside React so that every request shares it.

export type Session = { status: 'loading' | 'signedOut' | 'signedIn'; user: User | null };

let session: Session = { status: 'loading', user: null };
let refreshToken: string | null = null;
let accessToken: string | null = null;
let renewing: Promise<string> | null = null;
const listeners = new Set<() => void>();

export const getSession = () => session;

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function setSession(next: Session) {
  session = next;
  listeners.forEach((listener) => listener());
}

export async function restoreSession() {
  refreshToken = await loadToken();
  setSession({ status: refreshToken ? 'signedIn' : 'signedOut', user: null });
}

async function start(result: Schemas['SessionOut']) {
  refreshToken = result.refresh_token;
  accessToken = result.access_token;
  await saveToken(refreshToken);
  setSession({ status: 'signedIn', user: result.user });
}

async function end() {
  refreshToken = accessToken = null;
  setSession({ status: 'signedOut', user: null });
  await saveToken(null);
}

export async function logIn(body: Schemas['LoginIn']) {
  await start(await send('/auth/login', { method: 'POST', body }));
}

export async function signUp(body: Schemas['SignupIn']) {
  await start(await send('/auth/signup', { method: 'POST', body }));
}

export async function logOut() {
  const token = refreshToken;
  await end();
  if (token) {
    // Logging out has to work offline too, so a failure here is fine.
    await send('/auth/logout', { method: 'POST', body: { refresh_token: token } }).catch(() => {});
  }
}

/** Swap the refresh token for new tokens. Requests that need this at once share one swap. */
function renew(): Promise<string> {
  renewing ??= (async () => {
    const used = refreshToken;
    if (!used) throw new ApiError(401, 'Please log in again.');
    let tokens: Schemas['TokensOut'];
    try {
      tokens = await send('/auth/refresh', { method: 'POST', body: { refresh_token: used } });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401 && refreshToken === used) await end();
      throw error;
    }
    // They may have logged out while this was on its way.
    if (refreshToken !== used) throw new ApiError(401, 'Please log in again.');
    refreshToken = tokens.refresh_token;
    accessToken = tokens.access_token;
    await saveToken(refreshToken);
    return tokens.access_token;
  })().finally(() => {
    renewing = null;
  });
  return renewing;
}

/** Send a request as the logged in student, renewing the login when it has expired. */
export async function request<T>(path: string, options: Omit<Options, 'token'> = {}): Promise<T> {
  const token = accessToken ?? (await renew());
  try {
    return await send<T>(path, { ...options, token });
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error;
    const current = accessToken && accessToken !== token ? accessToken : await renew();
    return send<T>(path, { ...options, token: current });
  }
}

export async function getMe(): Promise<User> {
  const user = session.user ?? (await request<User>('/me'));
  if (session.status === 'signedIn' && !session.user) setSession({ status: 'signedIn', user });
  return user;
}

let categories: Category[] | null = null;

export async function getCategories(): Promise<Category[]> {
  categories ??= await request<Category[]>('/categories');
  return categories;
}

export const getCourse = (code: string) =>
  request<CourseDetail>(`/courses/${encodeURIComponent(code)}`);
