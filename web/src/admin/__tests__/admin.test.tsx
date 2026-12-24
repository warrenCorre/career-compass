import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import Admin from '../admin';

const text = 'You look after people who are sick and keep notes on how they are doing.';
const content = {
  summary: text,
  jobs: [{ code: '29-1141.00', text }],
  good_fit: ['You stay calm.', 'You like people.'],
  think_about: ['It can be tiring.', 'You see pain.'],
};
const course = { jobs: [{ code: '29-1141.00', title: 'Registered Nurses', description: '', tasks: [] }] };

let signedIn: boolean;
let publishAnswer: { status: number; body?: unknown };
const sent: { method: string; path: string; body: unknown }[] = [];

beforeEach(() => {
  signedIn = true;
  publishAnswer = { status: 204 };
  sent.length = 0;
  vi.stubGlobal('fetch', async (path: string, { method, body }: RequestInit) => {
    sent.push({ method: method!, path, body: body && JSON.parse(body as string) });
    const answer = (status: number, data?: unknown) =>
      new Response(data === undefined ? null : JSON.stringify(data), { status });
    if (path === '/api/admin/login') {
      signedIn = true;
      return answer(200, {});
    }
    if (!signedIn) return answer(401, { detail: 'Please log in.' });
    if (method === 'PUT') return answer(publishAnswer.status, publishAnswer.body);
    if (path === '/api/admin/me') return answer(200, { id: '1', email: 'admin@example.com' });
    if (path === '/api/admin/guides')
      return answer(200, [{ code: 'BSN', name: 'Nursing', draft: content, published: null }]);
    if (path === '/api/courses/BSN') return answer(200, course);
    return answer(200, { students: 1, top_courses: [], drafts: 1, published: 0, courses: 73, new_students: 0, students_with_results: 0 });
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const open = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/admin/*" element={<Admin />} />
      </Routes>
    </MemoryRouter>,
  );

test('nothing but the log in shows until the admin has logged in', async () => {
  signedIn = false;
  open('/admin/guides');
  await screen.findByText('Admin log in');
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
  expect(put.body).toEqual({ ...content, jobs: [{ code: '29-1141.00', text: `${text} Edited.` }] });
});

test('a refused guide says why and keeps the edits', async () => {
  publishAnswer = { status: 400, body: { detail: 'It mentions a number: "12".' } };
  open('/admin/guides/BSN');
  const box = await screen.findByLabelText<HTMLTextAreaElement>('Summary');
  fireEvent.change(box, { target: { value: `${text} 12 hours.` } });
  fireEvent.click(screen.getByText('Publish to students'));
  expect((await screen.findByRole('alert')).textContent).toContain('a number');
  expect(box.value).toBe(`${text} 12 hours.`);
});
