import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';

import { api, type CourseDetail, type Guide, type GuideContent } from './api';
import { Button, Problem, useApi } from './ui';

const FILTERS = {
  review: 'To review',
  published: 'Published',
  missing: 'No guide',
  all: 'All',
};
type Filter = keyof typeof FILTERS;

const matches = (guide: Guide, filter: Filter) =>
  filter === 'all' ||
  (filter === 'review' && !!guide.draft) ||
  (filter === 'published' && !!guide.published) ||
  (filter === 'missing' && !guide.draft && !guide.published);

export function Guides() {
  const { data, error } = useApi<Guide[]>('/admin/guides');
  const [filter, setFilter] = useState<Filter>('review');
  if (!data) return error ? <Problem message={error} /> : <p className="text-muted">Loading…</p>;
  const shown = data.filter((guide) => matches(guide, filter));
  return (
    <>
      <h1 className="text-3xl">Course guides</h1>
      <p className="mt-2 max-w-2xl text-muted">
        Drafts are written by AI from real job data. Students see a guide only after you publish it.
      </p>
      <div className="mt-6 flex flex-wrap gap-2">
        {(Object.keys(FILTERS) as Filter[]).map((key) => (
          <Button
            key={key}
            kind={key === filter ? 'primary' : 'outline'}
            aria-pressed={key === filter}
            onClick={() => setFilter(key)}
          >
            {FILTERS[key]} ({data.filter((guide) => matches(guide, key)).length})
          </Button>
        ))}
      </div>
      {shown.length === 0 && <p className="mt-6 text-muted">Nothing here.</p>}
      <ul className="mt-6 divide-y divide-line border-y border-line">
        {shown.map((guide) => (
          <li key={guide.code}>
            <Link
              to={`/admin/guides/${guide.code}`}
              className="flex justify-between gap-4 py-4 hover:text-green"
            >
              <span className="font-semibold">{guide.name}</span>
              <span className="shrink-0 text-muted">
                {[guide.draft && 'Draft', guide.published && 'Published'].filter(Boolean).join(', ') ||
                  'No guide'}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

export function GuideEditor() {
  const { code = '' } = useParams();
  const { data, error } = useApi<Guide[]>('/admin/guides');
  const { data: course, error: courseError } = useApi<CourseDetail>(
    `/courses/${encodeURIComponent(code)}`,
  );
  const guide = data?.find((g) => g.code === code);
  const problem = error ?? courseError ?? (data && !guide ? 'There is no course with that code.' : '');
  if (problem) return <Problem message={problem} />;
  if (!guide || !course) return <p className="text-muted">Loading…</p>;
  return <Editor key={code} guide={guide} course={course} next={next(data!, code)} />;
}

const next = (guides: Guide[], code: string) =>
  guides.find((guide) => guide.draft && guide.code !== code)?.code;

function Editor({ guide, course, next }: { guide: Guide; course: CourseDetail; next?: string }) {
  const navigate = useNavigate();
  const start = guide.draft ?? guide.published;
  const [content, setContent] = useState<GuideContent | null>(start ?? null);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const leave = () => navigate(next ? `/admin/guides/${next}` : '/admin/guides');

  async function run(work: () => Promise<unknown>) {
    setBusy(true);
    setProblem('');
    try {
      await work();
      leave();
    } catch (error) {
      setProblem((error as Error).message);
      setBusy(false);
    }
  }

  const publish = () => run(() => api(`/admin/guides/${guide.code}/published`, 'PUT', content));
  const remove = (which: 'draft' | 'published') => {
    const question =
      which === 'draft'
        ? 'Delete this draft? You can have a new one written later.'
        : 'Take this guide away from students? The text is deleted.';
    if (window.confirm(question)) run(() => api(`/admin/guides/${guide.code}/${which}`, 'DELETE'));
  };

  return (
    <>
      <Link to="/admin/guides" className="font-semibold text-green underline-offset-4 hover:underline">
        Back to guides
      </Link>
      <h1 className="mt-4 text-3xl">{guide.name}</h1>
      {!content ? (
        <p className="mt-4 text-muted">This course has no draft yet.</p>
      ) : (
        <form
          className="mt-6 max-w-3xl space-y-8"
          onSubmit={(event) => {
            event.preventDefault();
            publish();
          }}
        >
          <Text
            label="Summary"
            value={content.summary}
            onChange={(summary) => setContent({ ...content, summary })}
          />
          <fieldset className="space-y-5">
            <legend className="font-heading text-2xl">Jobs</legend>
            {content.jobs.map((job, i) => {
              const facts = course.jobs.find((j) => j.code === job.code);
              return (
                <div key={job.code}>
                  <Text
                    label={facts?.title ?? job.code}
                    value={job.text}
                    onChange={(text) =>
                      setContent({
                        ...content,
                        jobs: content.jobs.map((j, at) => (at === i ? { ...j, text } : j)),
                      })
                    }
                  />
                  {facts && (
                    <details className="mt-1 text-sm text-muted">
                      <summary className="cursor-pointer">Check it against the job data</summary>
                      <p className="mt-2">{facts.description}</p>
                      <ul className="mt-1 list-disc pl-5">
                        {facts.tasks.map((task) => (
                          <li key={task}>{task}</li>
                        ))}
                      </ul>
                    </details>
                  )}
                </div>
              );
            })}
          </fieldset>
          <Lines
            label="This could suit you if"
            lines={content.good_fit}
            onChange={(good_fit) => setContent({ ...content, good_fit })}
          />
          <Lines
            label="Think about"
            lines={content.think_about}
            onChange={(think_about) => setContent({ ...content, think_about })}
          />
          <Problem message={problem} />
          <div className="flex flex-wrap gap-3">
            <Button type="submit" disabled={busy}>
              {guide.draft ? 'Publish to students' : 'Save changes'}
            </Button>
            {guide.draft && (
              <Button kind="danger" disabled={busy} onClick={() => remove('draft')}>
                Delete draft
              </Button>
            )}
            {guide.published && (
              <Button kind="danger" disabled={busy} onClick={() => remove('published')}>
                Take away from students
              </Button>
            )}
          </div>
        </form>
      )}
    </>
  );
}

function Text({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block font-semibold">
      {label}
      <textarea
        required
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 block field-sizing-content min-h-20 w-full rounded-lg border border-line bg-white p-3 leading-relaxed font-normal"
      />
    </label>
  );
}

function Lines({
  label,
  lines,
  onChange,
}: {
  label: string;
  lines: string[];
  onChange: (lines: string[]) => void;
}) {
  return (
    <fieldset className="space-y-3">
      <legend className="font-heading text-2xl">{label}</legend>
      {lines.map((line, i) => (
        <textarea
          key={i}
          required
          aria-label={`${label}, line ${i + 1}`}
          value={line}
          onChange={(event) => onChange(lines.map((l, at) => (at === i ? event.target.value : l)))}
          className="block field-sizing-content w-full rounded-lg border border-line bg-white p-3"
        />
      ))}
    </fieldset>
  );
}
