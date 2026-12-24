import { useEffect, useState } from 'react';

import { api, type Student, type Students as Data } from './api';
import { Button, Field, Problem, useApi } from './ui';

const PAGE = 25;
const day = (value: string | null) =>
  value ? new Date(value).toLocaleDateString('en-PH', { dateStyle: 'medium' }) : 'Never';

export function Students() {
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');
  const [offset, setOffset] = useState(0);
  const [problem, setProblem] = useState('');
  const { data, error, reload } = useApi<Data>(
    `/admin/users?limit=${PAGE}&offset=${offset}&search=${encodeURIComponent(search)}`,
  );

  // Wait until they stop typing.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(text.trim());
      setOffset(0);
    }, 300);
    return () => clearTimeout(timer);
  }, [text]);

  async function toggle(student: Student) {
    const name = `${student.first_name} ${student.last_name}`;
    const question = student.is_active
      ? `Lock ${name}'s account? They will be logged out and can't log in until you unlock it.`
      : `Unlock ${name}'s account?`;
    if (!window.confirm(question)) return;
    setProblem('');
    try {
      await api(`/admin/users/${student.id}`, 'PATCH', { is_active: !student.is_active });
      reload();
    } catch (error) {
      setProblem((error as Error).message);
    }
  }

  return (
    <>
      <h1 className="text-3xl">Students</h1>
      <div className="mt-6 max-w-md">
        <Field
          label="Search by name, username or email"
          type="search"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </div>
      <div className="mt-6 space-y-4">
        <Problem message={problem || error || ''} />
        {data && (
          <>
            <p className="text-muted">
              {data.total} {data.total === 1 ? 'student' : 'students'}
            </p>
            <ul className="divide-y divide-line border-y border-line">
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
                  <Button kind={student.is_active ? 'danger' : 'outline'} onClick={() => toggle(student)}>
                    {student.is_active ? 'Lock' : 'Unlock'}
                  </Button>
                </li>
              ))}
            </ul>
            {data.total > PAGE && (
              <div className="flex items-center gap-4">
                <Button kind="outline" disabled={offset === 0} onClick={() => setOffset(offset - PAGE)}>
                  Newer
                </Button>
                <Button
                  kind="outline"
                  disabled={offset + PAGE >= data.total}
                  onClick={() => setOffset(offset + PAGE)}
                >
                  Older
                </Button>
                <span className="text-muted">
                  {offset + 1} to {Math.min(offset + PAGE, data.total)}
                </span>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
