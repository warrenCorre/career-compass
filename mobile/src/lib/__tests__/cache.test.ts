import * as cache from '../cache';

/** The app closed and opened again: a fresh copy that shares the phone's storage. */
function reopen(): typeof cache {
  let fresh = cache;
  const storage = jest.requireActual('@react-native-async-storage/async-storage');
  jest.isolateModules(() => {
    jest.doMock('@react-native-async-storage/async-storage', () => storage);
    fresh = jest.requireActual('../cache');
  });
  return fresh;
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 10));

afterEach(() => cache.clear());

test('what was kept is still there after the app was closed', async () => {
  cache.put('results', ['nursing']);
  await settle();
  const later = reopen();
  await later.restore();
  expect(later.peek('results')?.data).toEqual(['nursing']);
});

test('after logging out nothing is left on the phone', async () => {
  cache.put('results', ['nursing']);
  await cache.clear();
  const later = reopen();
  await later.restore();
  expect(later.peek('results')).toBeUndefined();
});

test('an answer for the student before does not reach the next one', async () => {
  let arrive: (data: string) => void = () => {};
  const asked = cache.load('me', () => new Promise<string>((resolve) => (arrive = resolve)));
  cache.clear();
  cache.put('me', 'second student');
  arrive('first student');
  await expect(asked).rejects.toThrow();
  expect(cache.peek('me')?.data).toBe('second student');
});

test('screens that ask at once share a request, and a failure keeps what was there', async () => {
  cache.put('aid', 'old');
  const get = jest.fn().mockRejectedValue(new Error('offline'));
  await Promise.allSettled([cache.load('aid', get), cache.load('aid', get)]);
  expect(get).toHaveBeenCalledTimes(1);
  expect(cache.peek('aid')?.data).toBe('old');
});

test('an answer from before a change is asked for again, so the change stays', async () => {
  const answers = [['law'], ['nursing', 'law']];
  let arrive: () => void = () => {};
  const waiting = new Promise<void>((resolve) => (arrive = resolve));
  const asked = cache.load('saved', async () => {
    const answer = answers.shift();
    await waiting;
    return answer;
  });
  cache.put('saved', ['nursing', 'law']);
  arrive();
  expect(await asked).toEqual(['nursing', 'law']);
  expect(cache.peek('saved')?.data).toEqual(['nursing', 'law']);
});
