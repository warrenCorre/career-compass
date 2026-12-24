import { useState, type FormEvent } from 'react';
import { Link, NavLink, Navigate, Route, Routes } from 'react-router';

import { Logo } from '../logo';
import { api, type Admin as AdminUser } from './api';
import { GuideEditor, Guides } from './guides';
import { Overview } from './overview';
import { Students } from './students';
import { Button, Field, Problem, useApi } from './ui';

export default function Admin() {
  const { data: me, error, reload } = useApi<AdminUser>('/admin/me');
  if (!me && !error) return <p className="p-8 text-muted">Loading…</p>;
  if (!me) return <Login onDone={reload} />;
  return <Panel me={me} />;
}

function Login({ onDone }: { onDone: () => void }) {
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setProblem('');
    try {
      await api('/admin/login', 'POST', form);
      onDone();
    } catch (error) {
      setProblem((error as Error).message);
    }
    setBusy(false);
  }

  return (
    <main className="mx-auto max-w-sm px-5 pt-16">
      <Logo className="h-10" />
      <h1 className="mt-6 text-3xl">Admin log in</h1>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <Field label="Email" name="email" type="email" autoComplete="username" required />
        <Field label="Password" name="password" type="password" autoComplete="current-password" required />
        <Field
          label="6-number code from your authenticator app"
          name="code"
          inputMode="numeric"
          pattern="[0-9]{6}"
          maxLength={6}
          autoComplete="one-time-code"
          required
        />
        <Problem message={problem} />
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? 'Logging in…' : 'Log in'}
        </Button>
      </form>
    </main>
  );
}

const tabs = [
  ['', 'Overview'],
  ['guides', 'Course guides'],
  ['students', 'Students'],
];

function Panel({ me }: { me: AdminUser }) {
  const [problem, setProblem] = useState('');
  async function logOut() {
    try {
      await api('/admin/logout', 'POST');
      window.location.assign('/admin');
    } catch (error) {
      setProblem((error as Error).message);
    }
  }
  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3">
          <Link to="/admin" aria-label="Overview">
            <Logo className="h-7" needle="white" />
          </Link>
          <nav className="order-last flex w-full gap-5 overflow-x-auto sm:order-none sm:w-auto">
            {tabs.map(([to, title]) => (
              <NavLink
                key={to}
                to={`/admin/${to}`}
                end={!to}
                className={({ isActive }) =>
                  `border-b-2 py-2 font-semibold whitespace-nowrap ${isActive ? 'border-green text-green' : 'border-transparent text-muted hover:text-ink'}`
                }
              >
                {title}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-4">
            <span className="hidden text-sm text-muted md:block">{me.email}</span>
            <Button kind="outline" onClick={logOut}>
              Log out
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-8">
        <Problem message={problem} />
        <Routes>
          <Route index element={<Overview />} />
          <Route path="guides" element={<Guides />} />
          <Route path="guides/:code" element={<GuideEditor />} />
          <Route path="students" element={<Students />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </main>
    </>
  );
}
