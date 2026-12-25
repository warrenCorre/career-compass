import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';

import { api, type Student, type Students as Data } from './api';
import { Button, Field, Heading, Problem, useApi } from './ui';

const PAGE = 25;
const day = (value: string | null) =>
  value ? new Date(value).toLocaleDateString('en-PH', { dateStyle: 'medium' }) : 'Never';

export function Students() {
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Math.floor(Number(params.get('page'))) || 1);
  // The search stays out of the URL, because it can be a student's name or email.
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState('');
  const [problem, setProblem] = useState('');
  const count = useRef<HTMLParagraphElement>(null);
  const offset = (page - 1) * PAGE;
  const { data, error, loading, reload } = useApi<Data>(
    `/admin/users?limit=${PAGE}&offset=${offset}&search=${encodeURIComponent(search)}`,
  );
  const pages = Math.max(1, Math.ceil((data?.total ?? 0) / PAGE));

  // Wait until they stop typing.
  useEffect(() => {
    if (text.trim() === search) return;
    const timer = setTimeout(() => {
      setSearch(text.trim());
      setParams({}, { replace: true });
    }, 300);
    return () => clearTimeout(timer);
  }, [text, search, setParams]);

  function open(to: number) {
    setParams(to > 1 ? { page: String(to) } : {});
    count.current?.focus({ preventScroll: true });
    count.current?.scrollIntoView({ behavior: 'instant' });
  }

  async function toggle(student: Student) {
    const name = `${student.first_name} ${student.last_name}`;
    const question = student.is_active
      ? `Lock ${name}'s account? They will be logged out and can't log in until you unlock it.`
      : `Unlock ${name}'s account?`;
    if (!window.confirm(question)) return;
    setProblem('');
    setSaving(student.id);
    try {
      await api(`/admin/users/${student.id}`, 'PATCH', { is_active: !student.is_active });
      reload();
    } catch (error) {
      setProblem((error as Error).message);
    }
    setSaving('');
  }

  return (
    <>
      <Heading>Students</Heading>
      <div className="mt-6 max-w-md">
        <Field
          label="Search by name, username or email"
          type="search"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </div>
      <div className="mt-6 space-y-4">
        <Problem message={problem} />
        <Problem message={error?.message} retry={reload} />
        <p
          ref={count}
          tabIndex={-1}
          role="status"
          className="scroll-mt-4 text-muted outline-none"
        >
          {loading ? 'Loading…' : data && summary(data, search, offset)}
        </p>
        {!!data?.users.length && (
          <ul
            className={`divide-y divide-line border-y border-line transition-opacity ${loading ? 'opacity-50' : ''}`}
          >
            {data.users.map((student) => (
              <li key={student.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 py-4">
                <div className="min-w-0 flex-1 basis-64">
                  <p className="font-semibold">
                    {student.first_name} {student.last_name}, {student.age}
                    {!student.is_active && <span className="ml-2 text-danger">Locked</span>}
                  </p>
                  <p className="break-words text-muted">
                    @{student.username}, {student.email}
                  </p>
                </div>
                <p className="text-sm text-muted">
                  Joined {day(student.created_at)}
                  <br />
                  Last log in {day(student.last_login_at)}
                </p>
                <Button
                  kind={student.is_active ? 'danger' : 'outline'}
                  className="ml-auto"
                  aria-label={`${student.is_active ? 'Lock' : 'Unlock'} ${student.first_name} ${student.last_name}, @${student.username}`}
                  disabled={saving === student.id}
                  onClick={() => toggle(student)}
                >
                  {student.is_active ? 'Lock' : 'Unlock'}
                </Button>
              </li>
            ))}
          </ul>
        )}
        {data && (pages > 1 || page > 1) && (
          <div className="flex items-center gap-4">
            <Button
              kind="outline"
              disabled={loading || page === 1}
              onClick={() => open(Math.min(page - 1, pages))}
            >
              Newer
            </Button>
            <Button kind="outline" disabled={loading || page >= pages} onClick={() => open(page + 1)}>
              Older
            </Button>
            <span className="text-muted">
              Page {page} of {pages}
            </span>
          </div>
        )}
      </div>
    </>
  );
}

function summary({ total, users }: Data, search: string, offset: number) {
  if (total === 0) return search ? `No student matches "${search}".` : 'There are no students yet.';
  if (users.length === 0) return 'There are no students on this page.';
  if (total <= PAGE) return `${total} ${total === 1 ? 'student' : 'students'}`;
  return `${offset + 1} to ${offset + users.length} of ${total.toLocaleString('en-PH')} students`;
}
