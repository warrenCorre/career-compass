import { instantSwitch } from '../instant';

/** A server that answers only when told to. */
function setUp() {
  const answers: { ok: () => void; fail: () => void }[] = [];
  const save = jest.fn(
    (_on: boolean) =>
      new Promise<void>((resolve, reject) =>
        answers.push({ ok: resolve, fail: () => reject(new Error('No signal')) }),
      ),
  );
  const show = jest.fn();
  return { answers, save, show, toggle: instantSwitch(false, save, show) };
}

const settle = () => new Promise((resolve) => setImmediate(resolve));

test('it changes before the server answers, and goes back when saving fails', async () => {
  const { answers, show, toggle } = setUp();
  toggle();
  expect(show).toHaveBeenLastCalledWith(true, '');
  answers[0].fail();
  await settle();
  expect(show).toHaveBeenLastCalledWith(false, 'No signal');
});

test('quick taps are saved in order, and end on the last one', async () => {
  const { answers, save, show, toggle } = setUp();
  toggle();
  toggle();
  expect(save.mock.calls).toEqual([[true]]);
  answers[0].ok();
  await settle();
  expect(save.mock.calls).toEqual([[true], [false]]);
  answers[1].ok();
  await settle();
  expect(show).toHaveBeenLastCalledWith(false, '');
});
