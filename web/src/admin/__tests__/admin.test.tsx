import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import Admin from '../admin';

const text = 'You look after people who are sick and keep notes on how they are doing.';
const content = {
  summary: text,
  jobs: [{ code: '29-1141.00', text }],
  good_fit: ['You stay calm.', 'You like people.'],
  think_about: ['It can be tiring.', 'You see pain.'],
};
const names = { BSIT: 'Information Technology', BSN: 'Nursing', BSA: 'Accountancy' };
const course = { jobs: [{ code: '29-1141.00', title: 'Registered Nurses', description: '', tasks: [] }] };

type Text = typeof content | null;
type Guide = { code: string; name: string; draft: Text; published: Text; version: string };

let signedIn: boolean;
let me: { id: string; email: string; role: string };
let guides: Guide[];
let staff: unknown[];
let users: unknown;
let refusal: { path: string; status: number; body: unknown } | undefined;
const sent: { method: string; path: string; body: unknown }[] = [];

beforeEach(() => {
  signedIn = true;
  me = { id: '1', email: 'admin@example.com', role: 'admin' };
  guides = Object.entries(names).map(([code, name]) => ({
    code,
    name,
    draft: content,
    published: null,
    version: 'first',
  }));
  refusal = undefined;
  sent.length = 0;
  vi.stubGlobal('fetch', async (path: string, { method, body }: RequestInit) => {
    sent.push({ method: method!, path, body: body && JSON.parse(body as string) });
    const answer = (status: number, data?: unknown) =>
      new Response(data === undefined ? null : JSON.stringify(data), { status });
    if (path === '/api/admin/invite') {
      if (method === 'PUT') return answer(204);
      return answer(200, { email: 'staff@example.com', totp_key: 'KEY', totp_url: 'otpauth://x' });
    }
    if (path === '/api/admin/login') {
      signedIn = true;
      return answer(200, me);
    }
    if (!signedIn) return answer(401, { detail: 'Please log in.' });
    if (refusal?.path === path) return answer(refusal.status, refusal.body);
    if (method === 'PUT') {
      const guide = guides.find((g) => path === `/api/admin/guides/${g.code}/published`)!;
      Object.assign(guide, { draft: null, published: JSON.parse(body as string).content, version: 'second' });
      return answer(200, guide);
    }
    if (path === '/api/admin/me') return answer(200, me);
    if (path === '/api/admin/guides') return answer(200, guides);
    if (path.startsWith('/api/courses/')) return answer(200, course);
    if (path === '/api/admin/staff') return answer(200, staff);
    if (path.startsWith('/api/admin/users')) return answer(200, users);
    return answer(200, { students: 1, top_courses: [], drafts: 1, published: 0, courses: 73, new_students: 0, students_with_results: 0 });
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function open(path: string) {
  const router = createMemoryRouter([{ path: '/admin/*', element: <Admin /> }], {
    initialEntries: [path],
  });
  render(<RouterProvider router={router} />);
  return router;
}

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const heading = (name: string) => screen.findByRole('heading', { level: 1, name });
const summary = () => screen.getByLabelText<HTMLTextAreaElement>('Summary');
const edit = (value: string) => fireEvent.change(summary(), { target: { value } });
const puts = () => sent.filter((r) => r.method === 'PUT');

async function logIn() {
  fireEvent.submit((await screen.findByLabelText('Password')).closest('form')!);
  await waitFor(() => expect(screen.queryByLabelText('Password')).toBeNull());
}

test('nothing but the log in shows until the admin has logged in', async () => {
  signedIn = false;
  open('/admin/guides');
  await screen.findByText('Admin and staff log in');
  expect(sent.map((r) => r.path)).toEqual(['/api/admin/me']);

  fireEvent.submit(screen.getByText('Log in').closest('form')!);
  expect(await screen.findByText('Nursing')).toBeTruthy();
});

test('publishing sends the text as the admin edited it', async () => {
  open('/admin/guides/BSN');
  const box = await screen.findByLabelText('Registered Nurses');
  fireEvent.change(box, { target: { value: `${text} Edited.` } });
  fireEvent.click(screen.getByText('Publish to students'));
  await waitFor(() => expect(sent.some((r) => r.method === 'PUT')).toBe(true));
  const put = sent.find((r) => r.method === 'PUT')!;
  expect(put.path).toBe('/api/admin/guides/BSN/published');
  expect(put.body).toEqual({
    content: { ...content, jobs: [{ code: '29-1141.00', text: `${text} Edited.` }] },
    version: 'first',
  });
});

test('a refused guide says why and keeps the edits', async () => {
  const path = '/api/admin/guides/BSN/published';
  refusal = { path, status: 400, body: { detail: 'It mentions a number: "12".' } };
  open('/admin/guides/BSN');
  const box = await screen.findByLabelText<HTMLTextAreaElement>('Summary');
  fireEvent.change(box, { target: { value: `${text} 12 hours.` } });
  fireEvent.click(screen.getByText('Publish to students'));
  expect((await screen.findByRole('alert')).textContent).toContain('a number');
  expect(box.value).toBe(`${text} 12 hours.`);
});

test('publishing goes on to the next draft, and never back to one that is done', async () => {
  open('/admin/guides/BSN');
  await heading('Nursing');
  click('Publish to students');
  await heading('Accountancy');
  click('Publish to students');
  await heading('Information Technology');
  click('Publish to students');
  await heading('Course guides');
  expect(puts().map((r) => r.path.split('/')[4])).toEqual(['BSN', 'BSA', 'BSIT']);
});

test('saving a published guide stays there, and can be done twice', async () => {
  Object.assign(guides[1], { draft: null, published: content });
  open('/admin/guides/BSN?show=published');
  await heading('Nursing');
  edit(`${text} Once.`);
  click('Save changes');
  await screen.findByText('Saved');
  edit(`${text} Twice.`);
  click('Save changes');
  await screen.findByText('Saved');
  expect(puts().map((r) => (r.body as { version: string }).version)).toEqual(['first', 'second']);
});

test("someone else's newer version is not overwritten, and can be opened", async () => {
  open('/admin/guides/BSN');
  await heading('Nursing');
  edit(`${text} Mine.`);
  const path = '/api/admin/guides/BSN/published';
  refusal = { path, status: 409, body: { detail: 'Someone changed this guide.' } };
  Object.assign(guides[1], {
    draft: null,
    published: { ...content, summary: `${text} Theirs.` },
    version: 'theirs',
  });
  click('Publish to students');
  await screen.findByText('Someone changed this guide.');
  expect(summary().value).toBe(`${text} Mine.`);

  vi.stubGlobal('confirm', () => true);
  click('Open the newest version');
  await waitFor(() => expect(summary().value).toBe(`${text} Theirs.`));
});

test('leaving with unsaved changes asks first', async () => {
  const ask = vi.fn(() => false);
  vi.stubGlobal('confirm', ask);
  open('/admin/guides/BSN');
  await heading('Nursing');
  const reload = () => fireEvent(window, new Event('beforeunload', { cancelable: true }));
  expect(reload()).toBe(true);

  edit(`${text} Edited.`);
  expect(reload()).toBe(false);
  fireEvent.click(screen.getByText('Back to guides'));
  expect(ask).toHaveBeenCalledOnce();
  expect(summary().value).toBe(`${text} Edited.`);

  ask.mockReturnValue(true);
  fireEvent.click(screen.getByText('Back to guides'));
  await heading('Course guides');
});

test('when the session ends, logging in again goes on with the same edits', async () => {
  open('/admin/guides/BSN');
  await heading('Nursing');
  edit(`${text} Edited.`);
  signedIn = false;
  click('Publish to students');
  await heading('Log in again');
  expect(summary().value).toBe(`${text} Edited.`);

  await logIn();
  await heading('Accountancy');
  expect(guides[1].published?.summary).toBe(`${text} Edited.`);
});

test("when someone else logs in, the first person's edits are dropped and not sent", async () => {
  open('/admin/guides/BSN');
  await heading('Nursing');
  edit(`${text} Edited.`);
  signedIn = false;
  click('Publish to students');
  await heading('Log in again');
  me = { id: '2', email: 'other@example.com', role: 'staff' };
  await logIn();
  await heading('Overview');
  expect(screen.getByText('other@example.com, staff')).toBeTruthy();
  expect(guides[1].published).toBeNull();
});

test('a server error is not taken for being logged out', async () => {
  refusal = { path: '/api/admin/me', status: 500, body: {} };
  open('/admin/guides');
  expect((await screen.findByRole('alert')).textContent).toContain('Something went wrong');
  expect(screen.queryByLabelText('Password')).toBeNull();

  refusal = undefined;
  click('Try again');
  await heading('Course guides');
});

test('a new link for someone who has not joined asks first', async () => {
  const ask = vi.fn(() => false);
  vi.stubGlobal('confirm', ask);
  staff = [{ id: 'a', email: 'new.staff@example.com', ready: false }];
  open('/admin/staff');
  fireEvent.click(await screen.findByText('New link'));
  expect(ask).toHaveBeenCalledWith(expect.stringContaining('already sent'));
  expect(sent.some((r) => r.method === 'POST')).toBe(false);
});

test('a student search says when nobody matches, and stays out of the URL', async () => {
  users = { total: 0, users: [] };
  const router = open('/admin/students?page=3');
  await screen.findByText('There are no students yet.');
  expect(sent.at(-1)!.path).toContain('offset=50');
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'ana@example.com' } });
  await screen.findByText('No student matches "ana@example.com".');
  expect(sent.at(-1)!.path).toContain('offset=0&search=ana%40example.com');
  expect(router.state.location.search).toBe('');
});

test('staff see the guides but no student or staff pages', async () => {
  me.role = 'staff';
  open('/admin/students');
  expect(await screen.findByText('Course guides', { selector: 'nav a' })).toBeTruthy();
  expect(screen.queryByText('Students', { selector: 'nav a' })).toBeNull();
  expect(screen.queryByText('Staff', { selector: 'nav a' })).toBeNull();
  expect(sent.some((r) => r.path.startsWith('/api/admin/users'))).toBe(false);
});

test('an invited staff member sets their password without being logged in', async () => {
  signedIn = false;
  window.location.hash = 'the-token';
  open('/admin/invite');
  const type = (label: RegExp | string, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  await screen.findByText('For staff@example.com.');
  type(/^Password/, 'a-long-password');
  type('Same password again', 'a-different-one');
  type(/^6-number/, '123456');
  fireEvent.submit(screen.getByText('Finish').closest('form')!);
  expect((await screen.findByRole('alert')).textContent).toContain("don't match");
  expect(sent.some((r) => r.method === 'PUT')).toBe(false);

  type('Same password again', 'a-long-password');
  fireEvent.submit(screen.getByText('Finish').closest('form')!);
  await screen.findByText('You can log in now');
  expect(sent.find((r) => r.method === 'PUT')!.body).toEqual({
    token: 'the-token',
    password: 'a-long-password',
    code: '123456',
  });
  window.location.hash = '';
});
