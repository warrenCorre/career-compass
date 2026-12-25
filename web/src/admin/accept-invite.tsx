import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useState, type FormEvent } from 'react';

import { Logo } from '../logo';
import { api, type InviteDetails } from './api';
import { Button, Field, Problem } from './ui';

/** Where a staff member sets up their own password and authenticator app. */
export function AcceptInvite() {
  const [token] = useState(() => window.location.hash.slice(1));
  const [details, setDetails] = useState<InviteDetails | null>(null);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let active = true;
    api<InviteDetails>('/admin/invite', 'POST', { token }).then(
      (data) => active && setDetails(data),
      (error: Error) => active && setProblem(error.message),
    );
    return () => {
      active = false;
    };
  }, [token]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { password, again, code } = Object.fromEntries(new FormData(event.currentTarget));
    if (password !== again) {
      setProblem("The passwords don't match.");
      return;
    }
    setBusy(true);
    setProblem('');
    try {
      await api('/admin/invite', 'PUT', { token, password, code });
      setDone(true);
    } catch (error) {
      setProblem((error as Error).message);
    }
    setBusy(false);
  }

  return (
    <main className="mx-auto max-w-md px-5 py-12">
      <Logo className="h-10" />
      <h1 className="mt-6 text-3xl">{done ? 'You can log in now' : 'Set up your login'}</h1>
      {done ? (
        <p className="mt-4">
          Wait for the next code in your authenticator app, then{' '}
          <a href="/admin" className="font-semibold text-green underline underline-offset-4">
            log in
          </a>
          .
        </p>
      ) : details ? (
        <form onSubmit={submit} className="mt-4 space-y-5">
          <p>For {details.email}.</p>
          <input type="hidden" autoComplete="username" value={details.email} />
          <Field
            label="Password, at least 12 characters"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={12}
            maxLength={128}
            required
          />
          <Field
            label="Same password again"
            name="again"
            type="password"
            autoComplete="new-password"
            required
          />
          <div>
            <p className="font-semibold">Scan this with an authenticator app</p>
            <p className="text-muted">Google Authenticator works, for example.</p>
            <div className="mt-3 w-fit rounded-2xl border border-line bg-white p-4">
              <QRCodeSVG value={details.totp_url} size={180} title="Code for your authenticator app" />
            </div>
            <p className="mt-3">
              Can&apos;t scan it? Type this key in the app:{' '}
              <span className="font-semibold break-all">{details.totp_key}</span>
            </p>
          </div>
          <Field
            label="6-number code the app shows"
            name="code"
            inputMode="numeric"
            pattern="[0-9]{6}"
            maxLength={6}
            autoComplete="one-time-code"
            required
          />
          <Problem message={problem} />
          <Button type="submit" disabled={busy} className="w-full">
            {busy ? 'Saving…' : 'Finish'}
          </Button>
        </form>
      ) : (
        <div className="mt-4">
          {problem ? <Problem message={problem} /> : <p className="text-muted">Loading…</p>}
        </div>
      )}
    </main>
  );
}
