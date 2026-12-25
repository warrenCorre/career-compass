import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useNavigate } from 'react-router';

import { Logo } from '../logo';
import { SkipLink } from '../skip-link';
import { AcceptInvite } from './accept-invite';
import { api, onSessionEnd, type Admin as AdminUser } from './api';
import { GuidePage } from './guide-editor';
import { Guides } from './guides';
import { Overview } from './overview';
import { Staff } from './staff';
import { Students } from './students';
import { Button, Field, Heading, Loading, Problem, useApi } from './ui';
import { forgetChanges, mayLeave } from './unsaved';

export default function Admin() {
  return (
    <>
      <title>Admin: CareerCompass</title>
      <meta name="robots" content="noindex" />
      <Routes>
        <Route path="invite" element={<AcceptInvite />} />
        <Route path="*" element={<Start />} />
      </Routes>
    </>
  );
}

function Start() {
  const { data, error, reload } = useApi<AdminUser>('/admin/me');
  const [loggedIn, setLoggedIn] = useState<AdminUser>();
  const me = loggedIn ?? data;
  if (me) return <Session first={me} />;
  if (error?.status === 401) return <Login onDone={setLoggedIn} />;
  return (
    <main className="mx-auto max-w-sm px-5 pt-16">
      <Logo className="mb-6 h-10" />
      {error ? <Problem message={error.message} retry={reload} /> : <Loading />}
    </main>
  );
}

/** The panel, and over it the log in when the session ends, so that nothing typed is lost. */
function Session({ first }: { first: AdminUser }) {
  const navigate = useNavigate();
  const [me, setMe] = useState(first);
  const [ended, setEnded] = useState(false);
  const waiting = useRef<(() => void)[]>([]);

  useEffect(() => {
    onSessionEnd(() => {
      setEnded(true);
      return new Promise((resolve) => waiting.current.push(resolve));
    });
    return () => onSessionEnd();
  }, []);

  function logInAgain(person: AdminUser) {
    if (person.id === me.id) {
      waiting.current.forEach((resolve) => resolve());
    } else {
      // Someone else: what the first person was doing is dropped, not sent in their name.
      forgetChanges();
      navigate('/admin', { replace: true });
    }
    waiting.current = [];
    setMe(person);
    setEnded(false);
  }

  return (
    <>
      <div inert={ended}>
        <Panel key={me.id} me={me} />
      </div>
      {ended && (
        <div className="fixed inset-0 z-20 overflow-y-auto bg-page pb-8">
          <Login again onDone={logInAgain} />
        </div>
      )}
    </>
  );
}

function Login({ again, onDone }: { again?: boolean; onDone: (me: AdminUser) => void }) {
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setProblem('');
    try {
      onDone(await api<AdminUser>('/admin/login', 'POST', form));
    } catch (error) {
      setProblem((error as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-sm px-5 pt-16">
      <Logo className="h-10" />
      <Heading className="mt-6">{again ? 'Log in again' : 'Admin and staff log in'}</Heading>
      {again && (
        <p className="mt-2">Your session ended. After you log in, you can go on where you were.</p>
      )}
      <form onSubmit={submit} className="mt-6 space-y-4">
        <Field label="Email" name="email" type="email" autoComplete="username" autoFocus={again} required />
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
];
const adminTabs = [
  ['students', 'Students'],
  ['staff', 'Staff'],
];

function Panel({ me }: { me: AdminUser }) {
  const [problem, setProblem] = useState('');
  const isAdmin = me.role === 'admin';
  async function logOut() {
    if (!mayLeave()) return;
    try {
      await api('/admin/logout', 'POST');
      forgetChanges();
      window.location.assign('/admin');
    } catch (error) {
      setProblem((error as Error).message);
    }
  }
  return (
    <>
      <SkipLink />
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3">
          <Link to="/admin" aria-label="Overview">
            <Logo className="h-7" needle="white" />
          </Link>
          <nav className="order-last flex w-full gap-5 overflow-x-auto sm:order-none sm:w-auto">
            {[...tabs, ...(isAdmin ? adminTabs : [])].map(([to, title]) => (
              <NavLink
                key={to}
                to={to ? `/admin/${to}` : '/admin'}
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
            <span className="hidden text-sm text-muted md:block">
              {me.email}, {me.role}
            </span>
            <Button kind="outline" onClick={logOut}>
              Log out
            </Button>
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto max-w-5xl px-5 py-8 outline-none">
        <Problem message={problem} />
        <Routes>
          <Route index element={<Overview />} />
          <Route path="guides" element={<Guides />} />
          <Route path="guides/:code" element={<GuidePage />} />
          {isAdmin && <Route path="students" element={<Students />} />}
          {isAdmin && <Route path="staff" element={<Staff />} />}
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </main>
    </>
  );
}
