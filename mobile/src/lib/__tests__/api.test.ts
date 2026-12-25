let mockSaved: string | null = null;
jest.mock('../storage', () => ({
  loadToken: async () => mockSaved,
  saveToken: async (token: string | null) => {
    mockSaved = token;
  },
}));

type Api = typeof import('../api');
let api: Api;
const server = jest.fn<{ status: number; body?: unknown }, [string, string | undefined]>();

beforeEach(async () => {
  mockSaved = 'refresh-1';
  server.mockReset();
  globalThis.fetch = jest.fn(async (url: string, options: RequestInit) => {
    const token = (options.headers as Record<string, string>).Authorization;
    const { status, body } = server(url.split('/api')[1], token);
    return { status, text: async () => (body === undefined ? '' : JSON.stringify(body)) };
  }) as unknown as typeof fetch;
  jest.resetModules();
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- a fresh copy for each test
  api = require('../api');
  await api.restoreSession();
});

const renewed = { status: 200, body: { access_token: 'new', refresh_token: 'refresh-2' } };
const calls = (path: string) => server.mock.calls.filter(([p]) => p === path).length;

test('a saved login is used, and requests at the same time renew it only once', async () => {
  server.mockImplementation((path) => (path === '/auth/refresh' ? renewed : { status: 200, body: 'ok' }));
  await Promise.all([api.request('/a'), api.request('/b')]);
  expect(calls('/auth/refresh')).toBe(1);
  expect(server).toHaveBeenCalledWith('/b', 'Bearer new');
  expect(mockSaved).toBe('refresh-2');
});

test('an expired access token is renewed and the request sent again', async () => {
  let expired = true;
  server.mockImplementation((path) => {
    if (path === '/auth/refresh') return renewed;
    if (expired) {
      expired = false;
      return { status: 401 };
    }
    return { status: 200, body: 'ok' };
  });
  await expect(api.request('/a')).resolves.toBe('ok');
});

test('a login that was ended on the server signs the student out and says so', async () => {
  server.mockReturnValue({ status: 401, body: { detail: 'Please log in again.' } });
  await expect(api.request('/me')).rejects.toThrow('Please log in again.');
  expect(api.getSession().status).toBe('signedOut');
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- the copy that this api uses
  const notice: typeof import('../notice') = require('../notice');
  expect(notice.getNotice()).toMatch('You were logged out');
  notice.hideNotice();
  expect(mockSaved).toBeNull();
});

test('having no signal does not sign the student out', async () => {
  server.mockImplementation(() => {
    throw new TypeError('Network request failed');
  });
  await expect(api.request('/me')).rejects.toThrow("Can't reach CareerCompass");
  expect(api.getSession().status).toBe('signedIn');
  expect(mockSaved).toBe('refresh-1');
});

test('logging out works without signal', async () => {
  server.mockImplementation(() => {
    throw new TypeError('Network request failed');
  });
  await api.logOut();
  expect(api.getSession().status).toBe('signedOut');
  expect(mockSaved).toBeNull();
});

test('logging out while the login is being renewed stays logged out', async () => {
  let answer = () => {};
  const waiting = new Promise<void>((resolve) => (answer = resolve));
  const fetchNow = globalThis.fetch;
  globalThis.fetch = (async (url: string, options: RequestInit) => {
    if (url.endsWith('/auth/refresh')) await waiting;
    return fetchNow(url, options);
  }) as typeof fetch;
  server.mockImplementation((path) => (path === '/auth/refresh' ? renewed : { status: 204 }));

  const pending = api.request('/me');
  await api.logOut();
  answer();
  await expect(pending).rejects.toThrow();
  expect(api.getSession().status).toBe('signedOut');
  expect(mockSaved).toBeNull();
});

test('field problems from the server are passed on by name', async () => {
  const detail = [{ loc: ['body', 'email'], msg: 'Value error, not a valid email' }];
  server.mockReturnValue({ status: 422, body: { detail } });
  const error = await api.logIn({ identifier: 'a', password: 'b' }).catch((e) => e);
  expect(error.fields).toEqual({ email: 'not a valid email' });
});

test('guests can look around without a login', async () => {
  mockSaved = null;
  await api.restoreSession();
  server.mockReturnValue({ status: 200, body: [] });
  await api.getCategories();
  await api.getCourse('BSIT');
  expect(server.mock.calls).toEqual([
    ['/categories', undefined],
    ['/courses/BSIT', undefined],
  ]);
  expect(api.getSession().status).toBe('signedOut');
});

test('saved courses are read only after a save that is still on its way', async () => {
  server.mockImplementation((path) => (path === '/auth/refresh' ? renewed : { status: 200, body: [] }));
  await api.request('/me');
  let arrive = () => {};
  const waiting = new Promise<void>((resolve) => (arrive = resolve));
  const fetchNow = globalThis.fetch;
  globalThis.fetch = (async (url: string, options: RequestInit) => {
    if (options.method === 'PUT') await waiting;
    return fetchNow(url, options);
  }) as typeof fetch;

  const save = api.setSaved('BSIT', true);
  const list = api.getSaved();
  await new Promise((resolve) => setImmediate(resolve));
  expect(calls('/me/saved')).toBe(0);
  arrive();
  await Promise.all([save, list]);
  expect(calls('/me/saved')).toBe(1);
});

test('an answer that arrives after logging out is not passed on', async () => {
  server.mockImplementation((path) => (path === '/auth/refresh' ? renewed : { status: 200, body: { id: 'ana' } }));
  await api.request('/me');
  const late = api.updateMe({ first_name: 'Ana' });
  const refused = expect(late).rejects.toThrow('Please log in again.');
  await api.logOut();
  await refused;
  // Imported here, because every test has its own copy.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  expect(require('../cache').peek('me')).toBeUndefined();
});
