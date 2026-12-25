export type SignupForm = {
  first_name: string;
  last_name: string;
  age: string;
  username: string;
  email: string;
  password: string;
};

export type Errors<T> = Partial<Record<keyof T, string>>;

export type ProfileForm = Pick<SignupForm, 'first_name' | 'last_name' | 'age'>;

export const checkEmail = (email: string) =>
  /^\S+@\S+\.\S+$/.test(email.trim()) ? undefined : 'Enter a valid email.';

export const checkPassword = (password: string) =>
  password.length >= 8 && /[0-9]/.test(password)
    ? undefined
    : 'Use at least 8 characters, with a number.';

export const isUsername = (username: string) => /^[A-Za-z0-9_.]{3,30}$/.test(username.trim());

/** The same limits as the API (backend/app/schemas.py), so students hear about them sooner. */
export function checkProfile(form: ProfileForm): Errors<ProfileForm> {
  const errors: Errors<ProfileForm> = {};
  if (!form.first_name.trim()) errors.first_name = 'Enter your first name.';
  if (!form.last_name.trim()) errors.last_name = 'Enter your last name.';

  const age = Number(form.age);
  if (!form.age.trim() || !Number.isInteger(age) || age > 100) errors.age = 'Enter your age.';
  else if (age < 17) errors.age = 'You need to be at least 17.';

  return errors;
}

export function checkSignup(form: SignupForm): Errors<SignupForm> {
  const errors: Errors<SignupForm> = checkProfile(form);
  if (!isUsername(form.username)) {
    errors.username = 'Use 3 to 30 letters, numbers, dots or underscores.';
  }
  const email = checkEmail(form.email);
  if (email) errors.email = email;
  const password = checkPassword(form.password);
  if (password) errors.password = password;
  return errors;
}
