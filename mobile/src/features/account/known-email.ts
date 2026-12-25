import { useEffect, useState } from 'react';

// Not a param of the screen, because those end up in its address.
let known = '';

/** Fills in the email on the next login screen that opens. */
export function passEmail(email = '') {
  known = email.trim();
}

/** The email passed on by the screen before. It works once, so nobody else on this phone sees it. */
export function useKnownEmail() {
  const [email] = useState(() => known);
  useEffect(() => passEmail(), []);
  return email;
}
