export type SignupForm = {
  first_name: string;
  last_name: string;
  age: string;
  username: string;
  email: string;
  password: string;
};

export type Errors<T> = Partial<Record<keyof T, string>>;

/** The same limits as the API (backend/app/schemas.py), so students hear about them sooner. */
export function checkSignup(form: SignupForm): Errors<SignupForm> {
  const errors: Errors<SignupForm> = {};
  if (!form.first_name.trim()) errors.first_name = 'Enter your first name.';
  if (!form.last_name.trim()) errors.last_name = 'Enter your last name.';

  const age = Number(form.age);
  if (!form.age.trim() || !Number.isInteger(age) || age > 100) errors.age = 'Enter your age.';
  else if (age < 17) errors.age = 'You need to be at least 17.';

  if (!/^[A-Za-z0-9_.]{3,30}$/.test(form.username.trim())) {
    errors.username = 'Use 3 to 30 letters, numbers, dots or underscores.';
  }
  if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) errors.email = 'Enter a valid email.';
  if (form.password.length < 8 || !/[0-9]/.test(form.password)) {
    errors.password = 'Use at least 8 characters, with a number.';
  }
  return errors;
}
