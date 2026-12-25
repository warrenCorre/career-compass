import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';

import type { Guide } from './api';
import { Button, Field, Heading, Loading, Problem, useApi } from './ui';

const FILTERS = {
  review: 'To review',
  published: 'Published',
  missing: 'No guide',
  all: 'All',
};
type Filter = keyof typeof FILTERS;

const inFilter = (guide: Guide, filter: Filter) =>
  filter === 'all' ||
  (filter === 'review' && !!guide.draft) ||
  (filter === 'published' && !!guide.published) ||
  (filter === 'missing' && !guide.draft && !guide.published);

const byName = (guides: Guide[], search: string) =>
  guides.filter((guide) => guide.name.toLowerCase().includes(search.trim().toLowerCase()));

/** What the list shows is in the URL, so that it survives a reload and opening a guide. */
function read(params: URLSearchParams) {
  const show = params.get('show') as Filter;
  return { filter: Object.hasOwn(FILTERS, show) ? show : 'review', search: params.get('q') ?? '' } as const;
}

/** Where a guide is in the list it was opened from, and which draft to review after it. */
export function around(guides: Guide[], code: string, params: URLSearchParams) {
  const { filter, search } = read(params);
  const named = byName(guides, search);
  const shown = guides.filter(
    (guide) => guide.code === code || (named.includes(guide) && inFilter(guide, filter)),
  );
  const at = shown.findIndex((guide) => guide.code === code);
  const here = guides.findIndex((guide) => guide.code === code);
  const drafts = named.filter((guide) => guide.draft && guide.code !== code);
  return {
    list: FILTERS[filter],
    position: at + 1,
    total: shown.length,
    previous: shown[at - 1]?.code,
    next: shown[at + 1]?.code,
    nextDraft: (drafts.find((guide) => guides.indexOf(guide) > here) ?? drafts[0])?.code,
  };
}

export function Guides() {
  const { data, error, reload } = useApi<Guide[]>('/admin/guides');
  return (
    <>
      <Heading>Course guides</Heading>
      <p className="mt-2 max-w-2xl text-muted">
        Drafts are written by AI from real job data. Students see a guide only after you publish it.
      </p>
      <div className="mt-6">
        {data ? <List guides={data} /> : error ? <Problem message={error.message} retry={reload} /> : <Loading />}
      </div>
    </>
  );
}

function List({ guides }: { guides: Guide[] }) {
  const [params, setParams] = useSearchParams();
  const { filter } = read(params);
  const [search, setSearch] = useState(() => read(params).search);
  const named = byName(guides, search);
  const shown = named.filter((guide) => inFilter(guide, filter));

  function change(name: 'show' | 'q', value: string) {
    setParams(
      (old) => {
        if (value) old.set(name, value);
        else old.delete(name);
        return old;
      },
      { replace: true },
    );
  }

  return (
    <>
      <div className="max-w-md">
        <Field
          label="Search by course name"
          type="search"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            change('q', event.target.value);
          }}
        />
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {(Object.keys(FILTERS) as Filter[]).map((key) => (
          <Button
            key={key}
            kind={key === filter ? 'primary' : 'outline'}
            aria-pressed={key === filter}
            onClick={() => change('show', key)}
          >
            {FILTERS[key]} ({named.filter((guide) => inFilter(guide, key)).length})
          </Button>
        ))}
      </div>
      {shown.length === 0 && <p className="mt-6 text-muted">Nothing here.</p>}
      <ul className="mt-6 divide-y divide-line border-y border-line">
        {shown.map((guide) => (
          <li key={guide.code}>
            <Link
              to={{ pathname: `/admin/guides/${guide.code}`, search: params.toString() }}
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
