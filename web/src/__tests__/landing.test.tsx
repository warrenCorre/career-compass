import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, expect, test, vi } from 'vitest';

async function open(apk: string) {
  vi.resetModules();
  vi.stubEnv('VITE_APK_URL', apk);
  const { Landing } = await import('../landing');
  render(
    <MemoryRouter>
      <Landing />
    </MemoryRouter>,
  );
}
afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

test('before there is an app file, nothing looks like a download', async () => {
  await open('');
  expect(screen.getAllByText('Coming soon to Android')).toHaveLength(2);
  expect(screen.queryByText('Get the app')).toBeNull();
  expect(screen.queryByText('Download for Android')).toBeNull();
});

test('with an app file, the first screen has its link and its QR code', async () => {
  const apk = 'https://example.com/app.apk';
  await open(apk);
  const hero = screen.getByRole('heading', { level: 1 }).closest('section')!;
  expect(hero.querySelector('a')!.getAttribute('href')).toBe(apk);
  expect(hero.querySelector('svg title')!.textContent).toContain('QR code');
});
