import { Link } from 'react-router';

import type { Overview as Data } from './api';
import { Heading, Loading, Problem, useApi } from './ui';

export function Overview() {
  const { data, error, reload } = useApi<Data>('/admin/overview');
  return (
    <>
      <Heading>Overview</Heading>
      <div className="mt-6">
        {data ? <Totals data={data} /> : error ? <Problem message={error.message} retry={reload} /> : <Loading />}
      </div>
    </>
  );
}

function Totals({ data }: { data: Data }) {
  const most = data.top_courses[0]?.students ?? 1;
  return (
    <>
      <dl className="flex flex-wrap gap-x-14 gap-y-6">
        <Number label="Students" value={data.students} />
        <Number label="New in the last 7 days" value={data.new_students} />
        <Number label="Finished the assessment" value={data.students_with_results} />
      </dl>

      <h2 className="mt-12 text-2xl">Course guides</h2>
      <p className="mt-2 text-lg">
        Students can read {data.published} of {data.courses}.{' '}
        {data.drafts > 0 ? (
          <Link to="/admin/guides" className="font-semibold text-green underline underline-offset-4">
            Review {data.drafts} {data.drafts === 1 ? 'draft' : 'drafts'}
          </Link>
        ) : (
          'No drafts are waiting.'
        )}
      </p>

      <h2 className="mt-12 text-2xl">Most common best matches</h2>
      {data.top_courses.length === 0 ? (
        <p className="mt-2 text-muted">Nobody has finished the assessment yet.</p>
      ) : (
        <ol className="mt-4 max-w-2xl space-y-4">
          {data.top_courses.map((course) => (
            <li key={course.code}>
              <div className="flex justify-between gap-4">
                <span>{course.name}</span>
                <span className="font-semibold">{course.students}</span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-green-soft">
                <div
                  className="h-2 rounded-full bg-green"
                  style={{ width: `${(course.students / most) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}

function Number({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="text-muted">{label}</dt>
      <dd className="font-heading text-4xl font-extrabold">{value.toLocaleString('en-PH')}</dd>
    </div>
  );
}
