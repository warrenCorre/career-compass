import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';

import { api, ApiError, type CourseDetail, type Guide, type GuideContent } from './api';
import { around } from './guides';
import { Button, Heading, Loading, Problem, useApi } from './ui';
import { forgetChanges, mayLeave, useUnsaved } from './unsaved';

/** Loads again for every course, so a guide never opens with text from before it was reviewed. */
export function GuidePage() {
  const { code = '' } = useParams();
  return <LoadGuide key={code} code={code} />;
}

function LoadGuide({ code }: { code: string }) {
  const [params] = useSearchParams();
  const guides = useApi<Guide[]>('/admin/guides');
  const course = useApi<CourseDetail>(`/courses/${encodeURIComponent(code)}`);
  const place = guides.data && around(guides.data, code, params);
  const guide = guides.data?.find((g) => g.code === code);
  const error = guides.error ?? course.error;
  const search = params.toString();

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-6">
        <Link
          to={{ pathname: '/admin/guides', search }}
          className="flex min-h-11 items-center font-semibold text-green underline-offset-4 hover:underline"
        >
          Back to guides
        </Link>
        {guide && place && (
          <nav aria-label="Guides" className="flex items-center gap-4">
            <Step code={place.previous} search={search}>
              Previous
            </Step>
            <span className="text-muted">
              {place.list}: {place.position} of {place.total}
            </span>
            <Step code={place.next} search={search}>
              Next
            </Step>
          </nav>
        )}
      </div>
      <div className="mt-2">
        {error ? (
          <Problem
            message={error.message}
            retry={() => {
              guides.reload();
              course.reload();
            }}
          />
        ) : !guides.data || !course.data ? (
          <Loading />
        ) : !guide ? (
          <Problem message="There is no course with that code." />
        ) : (
          <Editor
            key={guide.version}
            opened={guide}
            course={course.data}
            nextDraft={place?.nextDraft}
            openNewest={guides.reload}
          />
        )}
      </div>
    </>
  );
}

function Step({ code, search, children }: { code?: string; search: string; children: string }) {
  const look = 'flex min-h-11 items-center font-semibold';
  return code ? (
    <Link
      to={{ pathname: `/admin/guides/${code}`, search }}
      className={`${look} text-green underline-offset-4 hover:underline`}
    >
      {children}
    </Link>
  ) : (
    <span className={`${look} text-muted opacity-50`}>{children}</span>
  );
}

function Editor({
  opened,
  course,
  nextDraft,
  openNewest,
}: {
  opened: Guide;
  course: CourseDetail;
  nextDraft?: string;
  openNewest: () => void;
}) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const heading = useRef<HTMLHeadingElement>(null);
  const [guide, setGuide] = useState(opened);
  const start = guide.draft ?? guide.published;
  const [content, setContent] = useState(start);
  const [error, setError] = useState<ApiError>();
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const changed = JSON.stringify(content) !== JSON.stringify(start);
  useUnsaved(changed);

  useEffect(() => heading.current?.focus(), []);

  async function run(work: () => Promise<void>) {
    setBusy(true);
    setError(undefined);
    setSaved(false);
    try {
      await work();
    } catch (error) {
      setError(error as ApiError);
    }
    setBusy(false);
  }

  function goOn() {
    forgetChanges();
    navigate({
      pathname: nextDraft ? `/admin/guides/${nextDraft}` : '/admin/guides',
      search: params.toString(),
    });
  }

  const publish = () =>
    run(async () => {
      const body = { content, version: guide.version };
      const answer = await api<Guide>(`/admin/guides/${guide.code}/published`, 'PUT', body);
      if (guide.draft) return goOn();
      setGuide(answer);
      setContent((now) => (now === content ? answer.published : now));
      setSaved(true);
    });

  function deleteDraft() {
    if (!window.confirm('Delete this draft? You can have a new one written later.')) return;
    run(async () => {
      await api(`/admin/guides/${guide.code}/draft?version=${guide.version}`, 'DELETE');
      goOn();
    });
  }

  function unpublish() {
    if (!window.confirm('Take this guide away from students? The published text is deleted.')) return;
    if (guide.draft && !mayLeave()) return;
    run(async () => {
      await api(`/admin/guides/${guide.code}/published?version=${guide.version}`, 'DELETE');
      forgetChanges();
      openNewest();
    });
  }

  const unpublishButton = (
    <Button kind="danger" disabled={busy} onClick={unpublish}>
      Unpublish
    </Button>
  );

  return (
    <>
      <Heading ref={heading} tabIndex={-1}>
        {guide.name}
      </Heading>
      {guide.draft && guide.published && (
        <details className="mt-4 rounded-2xl bg-green-soft px-5 py-3 lg:w-3/5">
          <summary className="cursor-pointer py-1 font-semibold">
            Students see an older text now. Compare it with this draft
          </summary>
          <Published content={guide.published} course={course} />
          <div className="mt-4 mb-2">{unpublishButton}</div>
        </details>
      )}
      {!content ? (
        <p className="mt-4 text-muted">This course has no draft yet.</p>
      ) : (
        <form
          className="mt-6 space-y-8"
          onSubmit={(event) => {
            event.preventDefault();
            publish();
          }}
        >
          <div className="lg:w-3/5">
            <Text
              label="Summary"
              value={content.summary}
              onChange={(summary) => setContent({ ...content, summary })}
            />
          </div>
          <fieldset className="space-y-6">
            <legend className="font-heading text-2xl">Jobs</legend>
            {content.jobs.map((job, i) => {
              const facts = course.jobs.find((j) => j.code === job.code);
              return (
                <div key={job.code} className="lg:flex lg:gap-8">
                  <div className="lg:w-3/5 lg:shrink-0">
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
                  </div>
                  {facts && (
                    <>
                      <details className="mt-1 text-sm text-muted lg:hidden">
                        <summary className="cursor-pointer py-3">Check it against the job data</summary>
                        <JobData job={facts} />
                      </details>
                      <div className="hidden text-sm text-muted lg:block">
                        <p className="font-semibold">Job data</p>
                        <JobData job={facts} />
                      </div>
                    </>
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
          <div className="sticky bottom-0 -mx-5 space-y-3 border-t border-line bg-white px-5 py-3">
            <Problem message={error?.message} />
            <div className="flex flex-wrap items-center gap-3">
              {error?.status === 409 ? (
                <Button disabled={busy} onClick={() => mayLeave() && openNewest()}>
                  Open the newest version
                </Button>
              ) : (
                <>
                  <Button type="submit" disabled={busy}>
                    {guide.draft ? 'Publish to students' : 'Save changes'}
                  </Button>
                  {guide.draft ? (
                    <Button kind="danger" disabled={busy} onClick={deleteDraft}>
                      Delete draft
                    </Button>
                  ) : (
                    unpublishButton
                  )}
                </>
              )}
              <p role="status" className="font-semibold text-green">
                {saved && !changed ? 'Saved' : ''}
              </p>
            </div>
          </div>
        </form>
      )}
    </>
  );
}

function JobData({ job }: { job: CourseDetail['jobs'][number] }) {
  return (
    <>
      <p className="mt-1">{job.description}</p>
      <ul className="mt-1 list-disc pl-5">
        {job.tasks.map((task) => (
          <li key={task}>{task}</li>
        ))}
      </ul>
    </>
  );
}

function Published({ content, course }: { content: GuideContent; course: CourseDetail }) {
  return (
    <div className="mt-3 space-y-3 leading-relaxed">
      <p>{content.summary}</p>
      {content.jobs.map((job) => (
        <p key={job.code}>
          <span className="font-semibold">
            {course.jobs.find((j) => j.code === job.code)?.title ?? job.code}:
          </span>{' '}
          {job.text}
        </p>
      ))}
      <p>
        <span className="font-semibold">This could suit you if:</span> {content.good_fit.join(' ')}
      </p>
      <p>
        <span className="font-semibold">Think about:</span> {content.think_about.join(' ')}
      </p>
    </div>
  );
}

// Kept clear of the row of buttons that stays at the bottom of the screen.
const box =
  'block field-sizing-content w-full scroll-mb-32 rounded-lg border border-line bg-white p-3';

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
        className={`mt-1 min-h-20 leading-relaxed font-normal ${box}`}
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
    <fieldset className="space-y-3 lg:w-3/5">
      <legend className="font-heading text-2xl">{label}</legend>
      {lines.map((line, i) => (
        <textarea
          key={i}
          required
          aria-label={`${label}, line ${i + 1}`}
          value={line}
          onChange={(event) => onChange(lines.map((l, at) => (at === i ? event.target.value : l)))}
          className={box}
        />
      ))}
    </fieldset>
  );
}
