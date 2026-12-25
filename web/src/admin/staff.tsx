import { useState, type FormEvent } from 'react';

import { api, type Invite, type StaffMember } from './api';
import { Button, Field, Heading, Loading, Problem, useApi } from './ui';

export function Staff() {
  const { data, error, loading, reload } = useApi<StaffMember[]>('/admin/staff');
  const [invite, setInvite] = useState<{ email: string; link: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  async function run(work: () => Promise<void>) {
    setBusy(true);
    setProblem('');
    try {
      await work();
      reload();
    } catch (error) {
      setProblem((error as Error).message);
    }
    setBusy(false);
  }

  function show(email: string, { token }: Invite) {
    // After the #, so that the token never reaches a server's log.
    setInvite({ email, link: `${window.location.origin}/admin/invite#${token}` });
    setCopied(false);
  }

  async function copy(link: string) {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setProblem("The browser didn't allow copying. Select the link and copy it yourself.");
    }
  }

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const email = String(new FormData(form).get('email')).trim();
    run(async () => {
      show(email, await api<Invite>('/admin/staff', 'POST', { email }));
      form.reset();
    });
  }

  function inviteAgain(member: StaffMember) {
    const effect = member.ready
      ? 'They will be logged out, and need the link to set a new password and authenticator code.'
      : 'The link you already sent them will stop working.';
    if (!window.confirm(`Make a new link for ${member.email}? ${effect}`)) return;
    run(async () => show(member.email, await api<Invite>(`/admin/staff/${member.id}/invite`, 'POST')));
  }

  function remove(member: StaffMember) {
    if (!window.confirm(`Remove ${member.email}? They will be logged out at once.`)) return;
    run(async () => {
      await api(`/admin/staff/${member.id}`, 'DELETE');
      setInvite((shown) => (shown?.email === member.email ? null : shown));
    });
  }

  return (
    <>
      <Heading>Staff</Heading>
      <p className="mt-2 max-w-2xl text-muted">
        Staff can see the overview and review course guides. They can&apos;t see students or other
        staff.
      </p>
      <form onSubmit={add} className="mt-6 flex max-w-xl flex-wrap items-end gap-3">
        <div className="min-w-60 flex-1">
          <Field label="Email of the new staff member" name="email" type="email" required />
        </div>
        <Button type="submit" disabled={busy}>
          Make an invite link
        </Button>
      </form>
      <div className="mt-6 space-y-4">
        <Problem message={problem} />
        <Problem message={error?.message} retry={reload} />
        {invite && (
          <div className="max-w-2xl rounded-2xl bg-green-soft p-5">
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-60 flex-1">
                <Field
                  label={`Link for ${invite.email}`}
                  value={invite.link}
                  readOnly
                  onFocus={(event) => event.target.select()}
                />
              </div>
              <Button onClick={() => copy(invite.link)}>
                <span aria-live="polite">{copied ? 'Copied' : 'Copy link'}</span>
              </Button>
            </div>
            <p className="mt-3">
              Send this to them yourself. It works once, for 48 hours, and we can&apos;t show it
              again.
            </p>
          </div>
        )}
        {!data && loading && <Loading />}
        {data?.length === 0 && <p className="text-muted">There are no staff yet.</p>}
        {!!data?.length && (
          <ul className="divide-y divide-line rounded-2xl border border-line bg-white px-5">
            {data.map((member) => (
              <li key={member.id} className="flex flex-wrap items-center gap-3 py-4">
                <div className="min-w-0 flex-1 basis-60">
                  <p className="font-semibold break-words">{member.email}</p>
                  <p className="text-muted">
                    {member.ready ? 'Can log in' : "Hasn't used the invite link yet"}
                  </p>
                </div>
                <Button
                  kind="outline"
                  className="ml-auto"
                  aria-label={`New link for ${member.email}`}
                  disabled={busy}
                  onClick={() => inviteAgain(member)}
                >
                  New link
                </Button>
                <Button
                  kind="danger"
                  aria-label={`Remove ${member.email}`}
                  disabled={busy}
                  onClick={() => remove(member)}
                >
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
