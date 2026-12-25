import { useCallback, useEffect, useState, type ComponentProps } from 'react';

import { api, type ApiError } from './api';

export function Button({
  kind = 'primary',
  className = '',
  ...props
}: ComponentProps<'button'> & { kind?: 'primary' | 'outline' | 'danger' }) {
  const look = {
    primary: 'bg-green text-white hover:bg-green-dark',
    outline: 'border border-line bg-white text-ink hover:border-green',
    danger: 'border border-danger bg-white text-danger hover:bg-danger hover:text-white',
  }[kind];
  return (
    <button
      type="button"
      {...props}
      className={`min-h-11 rounded-full px-5 py-2 font-semibold transition-colors disabled:opacity-50 ${look} ${className}`}
    />
  );
}

export function Field({ label, ...props }: ComponentProps<'input'> & { label: string }) {
  return (
    <label className="block font-semibold">
      {label}
      <input
        {...props}
        className="mt-1 block min-h-11 w-full rounded-xl border border-line bg-white px-3 py-2 font-normal"
      />
    </label>
  );
}

/** The page's heading, which is also the title of the browser tab. */
export function Heading({
  children,
  className = '',
  ...props
}: ComponentProps<'h1'> & { children: string }) {
  return (
    <>
      <title>{`${children}: CareerCompass`}</title>
      <h1 {...props} className={`text-3xl outline-none ${className}`}>
        {children}
      </h1>
    </>
  );
}

export function Loading() {
  return <p className="text-muted">Loading…</p>;
}

export function Problem({ message, retry }: { message?: string; retry?: () => void }) {
  return message ? (
    <div role="alert" className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <p className="font-semibold text-danger">{message}</p>
      {retry && (
        <Button kind="outline" onClick={retry}>
          Try again
        </Button>
      )}
    </div>
  ) : null;
}

type Result<T> = { request?: string; path?: string; data?: T; error?: ApiError };

/** Load something from the API, and again when `reload` is called. Keeps the old data meanwhile. */
export function useApi<T>(path: string) {
  const [result, setResult] = useState<Result<T>>({});
  const [attempt, setAttempt] = useState(0);
  const request = `${attempt} ${path}`;
  useEffect(() => {
    let active = true;
    api<T>(path).then(
      (data) => active && setResult({ request, path, data }),
      (error: ApiError) =>
        active &&
        setResult((old) => ({ request, path, error, data: old.path === path ? old.data : undefined })),
    );
    return () => {
      active = false;
    };
  }, [path, request]);
  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  const loading = result.request !== request;
  return { data: result.data, error: loading ? undefined : result.error, loading, reload };
}
