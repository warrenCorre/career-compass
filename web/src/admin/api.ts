import type { components } from '../api-types';

type Schemas = components['schemas'];
export type Admin = Schemas['AdminOut'];
export type StaffMember = Schemas['StaffOut'];
export type Invite = Schemas['InviteOut'];
export type InviteDetails = Schemas['InviteDetailsOut'];
export type Overview = Schemas['OverviewOut'];
export type Student = Schemas['AdminUserOut'];
export type Students = Schemas['AdminUsersOut'];
export type Guide = Schemas['AdminGuideOut'];
export type GuideContent = Schemas['GuideContent'];
export type CourseDetail = Schemas['CourseDetailOut'];

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

let waitForLogIn: (() => Promise<void>) | undefined;

/** What to do when the session ends while the panel is open. Requests then wait for it, and go out again. */
export function onSessionEnd(wait?: () => Promise<void>) {
  waitForLogIn = wait;
}

export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "Can't reach the server. Check your connection and try again.");
  }
  if (response.status === 401 && waitForLogIn && path !== '/admin/login') {
    await waitForLogIn();
    return api(path, method, body);
  }
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (response.ok) return data as T;
  const detail = data?.detail;
  const message = Array.isArray(detail)
    ? detail.map((e: { loc: string[]; msg: string }) => `${e.loc.slice(1).join(' ')}: ${e.msg}`).join('. ')
    : typeof detail === 'string'
      ? detail
      : 'Something went wrong. Try again.';
  throw new ApiError(response.status, message);
}
