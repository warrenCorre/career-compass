export type ProfileForm = { first_name: string; last_name: string; age: string };
export type AccountForm = { username: string; email: string; password: string };

export type Errors<T> = Partial<Record<keyof T, string>>;

// The same limits as the API (backend/app/schemas.py), so students hear about them sooner.

export const TOO_YOUNG = 'You need to be at least 17.';

export const checkEmail = (email: string) =>
  /^\S+@\S+\.\S+$/.test(email.trim()) ? undefined : 'Enter an email like name@example.com.';

export const checkPassword = (password: string) =>
  password.length >= 8 && /[0-9]/.test(password)
    ? undefined
    : 'Use at least 8 characters, with a number.';

export const isUsername = (username: string) => /^[A-Za-z0-9_.]{3,30}$/.test(username.trim());

export function checkProfile(form: ProfileForm): Errors<ProfileForm> {
  const errors: Errors<ProfileForm> = {};
  if (!form.first_name.trim()) errors.first_name = 'Enter your first name.';
  if (!form.last_name.trim()) errors.last_name = 'Enter your last name.';

  const age = Number(form.age);
  if (!form.age.trim() || !Number.isInteger(age) || age > 100) errors.age = 'Enter your age in years.';
  else if (age < 17) errors.age = TOO_YOUNG;
  return errors;
}

export function checkAccount(form: AccountForm): Errors<AccountForm> {
  const errors: Errors<AccountForm> = {};
  if (!isUsername(form.username)) {
    errors.username = 'Use 3 to 30 letters, numbers, dots or underscores.';
  }
  const email = checkEmail(form.email);
  if (email) errors.email = email;
  const password = checkPassword(form.password);
  if (password) errors.password = password;
  return errors;
}
