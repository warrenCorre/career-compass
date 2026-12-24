import { checkSignup } from '../validate';

const good = {
  first_name: 'Ana',
  last_name: 'Cruz',
  age: '17',
  username: 'Ana.Cruz',
  email: 'ana@example.com',
  password: 'password1',
};

test('good details have no errors', () => {
  expect(checkSignup(good)).toEqual({});
});

test.each([
  ['first_name', '  '],
  ['last_name', ''],
  ['age', ''],
  ['age', '16'],
  ['age', '17.5'],
  ['age', '101'],
  ['username', 'has space'],
  ['username', 'ab'],
  ['email', 'nope'],
  ['password', 'short1'],
  ['password', 'nonumbers'],
])('%s "%s" is refused', (field, value) => {
  expect(Object.keys(checkSignup({ ...good, [field]: value }))).toEqual([field]);
});
