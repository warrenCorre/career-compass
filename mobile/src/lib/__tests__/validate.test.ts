import { checkAccount, checkProfile } from '../validate';

const profile = { first_name: 'Ana', last_name: 'Cruz', age: '17' };
const account = { username: 'Ana.Cruz', email: 'ana@example.com', password: 'password1' };

test('good details have no errors', () => {
  expect(checkProfile(profile)).toEqual({});
  expect(checkAccount(account)).toEqual({});
});

test.each([
  ['first_name', '  '],
  ['last_name', ''],
  ['age', ''],
  ['age', '16'],
  ['age', '17.5'],
  ['age', '101'],
])('%s "%s" is refused', (field, value) => {
  expect(Object.keys(checkProfile({ ...profile, [field]: value }))).toEqual([field]);
});

test.each([
  ['username', 'has space'],
  ['username', 'ab'],
  ['email', 'nope'],
  ['password', 'short1'],
  ['password', 'nonumbers'],
])('%s "%s" is refused', (field, value) => {
  expect(Object.keys(checkAccount({ ...account, [field]: value }))).toEqual([field]);
});
