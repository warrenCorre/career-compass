import Constants from 'expo-constants';
import type { Href } from 'expo-router';

import type { components } from './api-types';
import { clear, load, peek, put, restore } from './cache';
import { notify } from './notice';
import { loadToken, saveToken } from './storage';

type Schemas = components['schemas'];
export type User = Schemas['UserOut'];
export type Category = Schemas['CategoryOut'];
export type CourseDetail = Schemas['CourseDetailOut'];
export type Course = Schemas['CourseOut'];
export type SavedCourse = Pick<Course, 'code' | 'name'>;
export type School = Schemas['SchoolOut'];
export type Schools = Schemas['SchoolsOut'];
export type SchoolQuery = { search: string; region: string; type?: 'state' | 'local' | 'private' };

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

export type Session = {
  status: 'loading' | 'signedOut' | 'signedIn';
  /** The screen to open after logging in or out, when it isn't the first one. */
  next?: Href;
};

let session: Session = { status: 'loading' };
let refreshToken: string | null = null;
let accessToken: string | null = null;
let renewing: Promise<string> | null = null;
/** Goes up with every login and logout, so that a late answer can't end up with someone else. */
let login = 0;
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
  [refreshToken] = await Promise.all([loadToken(), restore()]);
  if (!refreshToken) clear();
  setSession({ status: refreshToken ? 'signedIn' : 'signedOut' });
}

async function start(result: Schemas['SessionOut'], next?: Href) {
  login += 1;
  clear();
  put('me', result.user);
  refreshToken = result.refresh_token;
  accessToken = result.access_token;
  // A phone that can't store the login keeps it until the app closes.
  await saveToken(refreshToken).catch(() => {});
  setSession({ status: 'signedIn', next });
}

async function end(next?: Href) {
  login += 1;
  clear();
  refreshToken = accessToken = null;
  setSession({ status: 'signedOut', next });
  await saveToken(null);
}

export async function logIn(body: Schemas['LoginIn'], next?: Href) {
  await start(await send('/auth/login', { method: 'POST', body }), next);
}

export async function signUp(body: Schemas['SignupIn'], next?: Href) {
  await start(await send('/auth/signup', { method: 'POST', body }), next);
}

export const checkUsername = (username: string) =>
  send<Schemas['UsernameOut']>('/auth/check-username', { method: 'POST', body: { username } });

export async function logOut(next?: Href) {
  const token = refreshToken;
  await end(next);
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
      if (error instanceof ApiError && error.status === 401 && refreshToken === used) {
        await end('/login');
        notify('You were logged out. Please log in again.');
      }
      throw error;
    }
    // They may have logged out while this was on its way.
    if (refreshToken !== used) throw new ApiError(401, 'Please log in again.');
    refreshToken = tokens.refresh_token;
    accessToken = tokens.access_token;
    await saveToken(refreshToken).catch(() => {});
    return tokens.access_token;
  })().finally(() => {
    renewing = null;
  });
  return renewing;
}

/** Send a request as the logged in student, renewing the login when it has expired. */
export async function request<T>(path: string, options: Omit<Options, 'token'> = {}): Promise<T> {
  const mine = login;
  const token = accessToken ?? (await renew());
  let answer: T;
  try {
    answer = await send<T>(path, { ...options, token });
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401 || mine !== login) throw error;
    const current = accessToken && accessToken !== token ? accessToken : await renew();
    answer = await send<T>(path, { ...options, token: current });
  }
  // They logged out while this was on its way, and nothing of theirs may be kept after that.
  if (mine !== login) throw new ApiError(401, 'Please log in again.');
  return answer;
}

export const getMe = () => request<User>('/me');

/** Who is logged in, also without signal once it is known. */
export const whoAmI = async () => peek<User>('me')?.data ?? load('me', getMe);

export async function updateMe(body: Schemas['ProfileIn']): Promise<User> {
  const user = await request<User>('/me', { method: 'PATCH', body });
  put('me', user);
  return user;
}

export const changePassword = (body: Schemas['ChangePasswordIn']) =>
  request<void>('/me/password', { method: 'POST', body });

export async function deleteAccount(password: string) {
  await request('/me/delete', { method: 'POST', body: { password } });
  await end();
}

export const askForResetCode = (email: string) =>
  send('/auth/forgot-password', { method: 'POST', body: { email } });

export const resetPassword = (body: Schemas['ResetPasswordIn']) =>
  send('/auth/reset-password', { method: 'POST', body });

// Anyone can look around, so these don't need a login.

export const getCategories = () => send<Category[]>('/categories');

export const getCourse = (code: string) =>
  send<CourseDetail>(`/courses/${encodeURIComponent(code)}`);

export const getAid = () => send<Schemas['AidOut']>('/aid');

export function getSchools({ search, region, type }: SchoolQuery, offset = 0): Promise<Schools> {
  const params = [`offset=${offset}`];
  if (search) params.push(`search=${encodeURIComponent(search)}`);
  if (region) params.push(`region=${encodeURIComponent(region)}`);
  if (type) params.push(`type=${type}`);
  return send(`/schools?${params.join('&')}`);
}

let saving: Promise<unknown> = Promise.resolve();

export async function getSaved(): Promise<SavedCourse[]> {
  // Courses saved a moment ago may still be on their way to the server, one after another.
  for (let last; last !== saving; ) {
    last = saving;
    await last;
  }
  return request<SavedCourse[]>('/me/saved');
}

export function setSaved(code: string, saved: boolean): Promise<void> {
  const sent = request<void>(`/me/saved/${encodeURIComponent(code)}`, {
    method: saved ? 'PUT' : 'DELETE',
  });
  saving = Promise.allSettled([saving, sent]);
  return sent;
}

/** How one course fits the student, from the answers of their latest result. */
export const getFit = (code: string) =>
  request<Schemas['CourseMatchOut'] | null>(`/assessment/fit/${encodeURIComponent(code)}`);
